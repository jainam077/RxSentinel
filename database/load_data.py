import xml.etree.ElementTree as ET
import psycopg2

DB = {
    "dbname": "rxsentinel",
    "user": "jainam",
    "host": "localhost",
    "port": "5432"
}

NS = {'db': 'http://www.drugbank.ca'}

def get_text(el, path):
    node = el.find(path, NS)
    return node.text.strip() if node is not None and node.text else None

def get_float(el, path):
    val = get_text(el, path)
    try: return float(val)
    except: return None

print("Connecting to database...")
conn = psycopg2.connect(**DB)
cur = conn.cursor()
cur.execute("SET session_replication_role = replica;")
conn.commit()
print("Parsing XML... (this may take a few minutes for 1.9GB)")
tree = ET.parse('full_database.xml')
root = tree.getroot()

drugs_loaded        = 0
interactions_loaded = 0
targets_loaded      = 0
adverse_loaded      = 0

print("Loading drugs...")
for drug in root.findall('db:drug', NS):
    try:
        # Primary DrugBank ID
        primary_id = None
        for id_el in drug.findall('db:drugbank-id', NS):
            if id_el.get('primary') == 'true':
                primary_id = id_el.text
                break
        if not primary_id:
            continue

        name             = get_text(drug, 'db:name')
        dtype            = drug.get('type')
        description      = get_text(drug, 'db:description')
        half_life        = get_text(drug, 'db:half-life')
        toxicity         = get_text(drug, 'db:toxicity')

        # Molecular weight
        mw = None
        mw_el = drug.find('db:calculated-properties', NS)
        if mw_el:
            for prop in mw_el.findall('db:property', NS):
                kind = get_text(prop, 'db:kind')
                if kind == 'Molecular Weight':
                    try: mw = float(get_text(prop, 'db:value'))
                    except: pass
                    break

        # Approval status from groups
        status = 'experimental'
        groups_el = drug.find('db:groups', NS)
        if groups_el:
            group_vals = [g.text for g in groups_el.findall('db:group', NS) if g.text]
            if 'approved' in group_vals:     status = 'approved'
            elif 'investigational' in group_vals: status = 'investigational'
            elif 'illicit' in group_vals:    status = 'illicit'
            elif 'withdrawn' in group_vals:  status = 'withdrawn'

        cur.execute("""
            INSERT INTO Drug (drug_id, name, type, description, molecular_weight, approval_status, half_life, toxicity)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (drug_id) DO NOTHING
        """, (primary_id, name, dtype, description, mw, status, half_life, toxicity))

        # ── Categories ──────────────────────────────────
        cats_el = drug.find('db:categories', NS)
        if cats_el:
            for cat in cats_el.findall('db:category', NS):
                cat_name = get_text(cat, 'db:category')
                mesh_id  = get_text(cat, 'db:mesh-id')
                if not cat_name:
                    continue
                cur.execute("""
                    INSERT INTO Category (name, mesh_id)
                    VALUES (%s,%s)
                    ON CONFLICT DO NOTHING
                    RETURNING category_id
                """, (cat_name, mesh_id))
                row = cur.fetchone()
                if row:
                    cat_id = row[0]
                else:
                    cur.execute("SELECT category_id FROM Category WHERE name=%s", (cat_name,))
                    row = cur.fetchone()
                    if row:
                        cat_id = row[0]
                    else:
                        continue
                cur.execute("""
                    INSERT INTO DrugCategorizations (drug_id, category_id)
                    VALUES (%s,%s) ON CONFLICT DO NOTHING
                """, (primary_id, cat_id))

        # ── Targets / Enzymes / Carriers / Transporters ─
        for kind, tag in [
            ('target','db:targets'),
            ('enzyme','db:enzymes'),
            ('carrier','db:carriers'),
            ('transporter','db:transporters'),
        ]:
            section = drug.find(tag, NS)
            if not section:
                continue
            tag_singular = tag.replace('db:','').rstrip('s')
            for entity in section.findall(f'db:{tag_singular}', NS):
                biodb_id = get_text(entity, 'db:id')
                ent_name = get_text(entity, 'db:name')
                if not biodb_id:
                    continue
                organism = get_text(entity, 'db:organism')

                # Gene name from polypeptide
                gene_name = None
                poly_el = entity.find('.//db:polypeptide', NS)
                if poly_el:
                    gene_el = poly_el.find('db:gene-name', NS)
                    gene_name = gene_el.text if gene_el is not None else None

                cur.execute("""
                    INSERT INTO BioEntity (biodb_id, name, kind, organism, gene_name)
                    VALUES (%s,%s,%s,%s,%s)
                    ON CONFLICT (biodb_id) DO NOTHING
                """, (biodb_id, ent_name, kind, organism, gene_name))

                cur.execute("""
                    INSERT INTO Bonds (drug_id, biodb_id)
                    VALUES (%s,%s) ON CONFLICT DO NOTHING
                """, (primary_id, biodb_id))

                # Polypeptides
                for poly in entity.findall('.//db:polypeptide', NS):
                    uniprot_id = poly.get('id')
                    if not uniprot_id:
                        continue
                    p_name = get_text(poly, 'db:name')
                    gene_seq = get_text(poly, 'db:amino-acid-sequence')
                    p_org  = get_text(poly, 'db:organism')
                    chr_loc = get_text(poly, 'db:chromosome-location')

                    cur.execute("""
                        INSERT INTO Polypeptide (uniprot_id, name, organism, chromosome_location)
                        VALUES (%s,%s,%s,%s)
                        ON CONFLICT (uniprot_id) DO NOTHING
                    """, (uniprot_id, p_name, p_org, chr_loc))

                    cur.execute("""
                        INSERT INTO BioEntityComponents (biodb_id, uniprot_id)
                        VALUES (%s,%s) ON CONFLICT DO NOTHING
                    """, (biodb_id, uniprot_id))

                targets_loaded += 1

        # ── Drug-Drug Interactions ───────────────────────
        ddi_el = drug.find('db:drug-interactions', NS)
        if ddi_el:
            for ddi in ddi_el.findall('db:drug-interaction', NS):
                other_id    = get_text(ddi, 'db:drugbank-id')
                description = get_text(ddi, 'db:description')
                if not other_id or other_id == primary_id:
                    continue
                # Enforce drug_id_1 < drug_id_2
                id1, id2 = (primary_id, other_id) if primary_id < other_id else (other_id, primary_id)
                cur.execute("""
                    INSERT INTO Interaction (drug_id_1, drug_id_2, description)
                    VALUES (%s,%s,%s) ON CONFLICT DO NOTHING
                """, (id1, id2, description))
                interactions_loaded += 1

        drugs_loaded += 1
        if drugs_loaded % 500 == 0:
            conn.commit()
            print(f"  Loaded {drugs_loaded} drugs, {interactions_loaded} interactions, {targets_loaded} targets...")

    except Exception as e:
        print(f"  Error on drug {primary_id}: {e}")
        conn.rollback()
        continue

cur.execute("SET session_replication_role = DEFAULT;")
conn.commit()
print(f"\nDone!")
print(f"  Drugs:        {drugs_loaded}")
print(f"  Interactions: {interactions_loaded}")
print(f"  Targets:      {targets_loaded}")
cur.close()
conn.close()