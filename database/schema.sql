CREATE TABLE Drug (
    drug_id VARCHAR PRIMARY KEY,
    name VARCHAR,
    type VARCHAR,
    description TEXT,
    molecular_weight FLOAT,
    approval_status VARCHAR,
    half_life VARCHAR,
    toxicity TEXT
);

CREATE TABLE Category (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR,
    mesh_id VARCHAR,
    description TEXT
);

CREATE TABLE BioEntity (
    biodb_id VARCHAR PRIMARY KEY,
    name VARCHAR,
    kind VARCHAR,
    organism VARCHAR,
    gene_name VARCHAR
);

CREATE TABLE Polypeptide (
    uniprot_id VARCHAR PRIMARY KEY,
    name VARCHAR,
    gene_sequence TEXT,
    molecular_weight FLOAT,
    organism VARCHAR,
    chromosome_location VARCHAR
);

CREATE TABLE Interaction (
    interaction_id SERIAL PRIMARY KEY,
    drug_id_1 VARCHAR REFERENCES Drug(drug_id),
    drug_id_2 VARCHAR REFERENCES Drug(drug_id),
    description TEXT,
    severity VARCHAR,
    CHECK (drug_id_1 < drug_id_2)
);

CREATE TABLE AdverseEffect (
    adverse_effect_id SERIAL PRIMARY KEY,
    drug_id VARCHAR REFERENCES Drug(drug_id),
    condition_name VARCHAR,
    incidence_rate FLOAT,
    severity VARCHAR,
    relationship_type VARCHAR
);

CREATE TABLE DrugCategorizations (
    drug_id VARCHAR REFERENCES Drug(drug_id),
    category_id INT REFERENCES Category(category_id),
    PRIMARY KEY (drug_id, category_id)
);

CREATE TABLE Bonds (
    bond_id SERIAL PRIMARY KEY,
    drug_id VARCHAR REFERENCES Drug(drug_id),
    biodb_id VARCHAR REFERENCES BioEntity(biodb_id),
    action_type VARCHAR,
    known_action VARCHAR
);

CREATE TABLE BioEntityComponents (
    biodb_id VARCHAR REFERENCES BioEntity(biodb_id),
    uniprot_id VARCHAR REFERENCES Polypeptide(uniprot_id),
    PRIMARY KEY (biodb_id, uniprot_id)
);