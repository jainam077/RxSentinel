import xml.etree.ElementTree as ET
import psycopg2
import os

DATABASE_URL = os.environ.get('DATABASE_URL')
NS = 'http://www.drugbank.ca'

def get_connection():
    if DATABASE_URL:
        return psycopg2.connect(DATABASE_URL)
    return psycopg2.connect(dbname="rxsentinel", user="jainam", host="localhost", port="5432")

print("Loading interactions...")
conn = get_connection()
cur  = conn.cursor()
interactions_loaded = 0
batch = 0

for event, el in ET.iterparse('full_database.xml', events=['end']):
    if el.tag != f'{{{NS}}}drug' or el.get('type') is None:
        el.clear()
        continue

    try:
        # Get primary drug ID
        primary_id = None
        for id_el in el.findall(f'{{{NS}}}drugbank-id'):
            if id_el.get('primary') == 'true':
                primary_id = id_el.text
                break
        if not primary_id:
            el.clear()
            continue

        # Get interactions
        ddi_el = el.find(f'{{{NS}}}drug-interactions')
        if ddi_el is not None:
            for ddi in ddi_el.findall(f'{{{NS}}}drug-interaction'):
                other_id_el = ddi.find(f'{{{NS}}}drugbank-id')
                desc_el     = ddi.find(f'{{{NS}}}description')
                other_id    = other_id_el.text if other_id_el is not None else None
                description = desc_el.text     if desc_el     is not None else None

                if not other_id or other_id == primary_id:
                    continue

                id1, id2 = (primary_id, other_id) if primary_id < other_id else (other_id, primary_id)

                try:
                    cur.execute("""
                        INSERT INTO Interaction (drug_id_1, drug_id_2, description)
                        VALUES (%s,%s,%s) ON CONFLICT DO NOTHING
                    """, (id1, id2, description))
                    interactions_loaded += 1
                    batch += 1
                    if batch % 10000 == 0:
                        conn.commit()
                        conn.close()
                        conn = get_connection()
                        cur  = conn.cursor()
                        print(f"  {interactions_loaded} interactions loaded...")
                except Exception:
                    conn.rollback()
                    continue

    except Exception as e:
        print(f"  Error {primary_id}: {e}")
        conn.rollback()
    finally:
        el.clear()

conn.commit()
cur.close()
conn.close()
print(f"\nDone! {interactions_loaded} interactions loaded.")