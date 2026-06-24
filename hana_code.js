const HANA_CODE_SNIPPETS = {
  ddl: `--======================================================================--
-- DATABASE SCHEMA & TABLE DEFINITION (DDL)
-- Tool: SAP HANA Database Explorer / SQL Console
--======================================================================--

-- Create Schema
CREATE SCHEMA "ANALYTICS_DB";

-- 1. Create Customers Table
CREATE COLUMN TABLE "ANALYTICS_DB"."CUSTOMERS" (
  "CUSTOMER_ID" NVARCHAR(10) PRIMARY KEY,
  "CUSTOMER_NAME" NVARCHAR(100) NOT NULL,
  "REGION" NVARCHAR(50),
  "COUNTRY" NVARCHAR(50)
);

-- 2. Create Products Table
CREATE COLUMN TABLE "ANALYTICS_DB"."PRODUCTS" (
  "PRODUCT_ID" NVARCHAR(10) PRIMARY KEY,
  "PRODUCT_NAME" NVARCHAR(100) NOT NULL,
  "CATEGORY" NVARCHAR(50),
  "UNIT_PRICE" DECIMAL(15, 2)
);

-- 3. Create Sales Table (Fact Table)
CREATE COLUMN TABLE "ANALYTICS_DB"."SALES" (
  "SALES_ID" NVARCHAR(12) PRIMARY KEY,
  "CUSTOMER_ID" NVARCHAR(10),
  "PRODUCT_ID" NVARCHAR(10),
  "QUANTITY" INTEGER,
  "SALES_AMOUNT" DECIMAL(15, 2),
  "SALES_DATE" DATE,
  FOREIGN KEY ("CUSTOMER_ID") REFERENCES "ANALYTICS_DB"."CUSTOMERS"("CUSTOMER_ID"),
  FOREIGN KEY ("PRODUCT_ID") REFERENCES "ANALYTICS_DB"."PRODUCTS"("PRODUCT_ID")
);`,

  dml: `--======================================================================--
-- MOCK DATA POPULATION (DML)
-- Inserting records into CUSTOMERS, PRODUCTS, and SALES
--======================================================================--

-- Populate Customers
INSERT INTO "ANALYTICS_DB"."CUSTOMERS" VALUES ('C001', 'TATA Motors', 'North', 'India');
INSERT INTO "ANALYTICS_DB"."CUSTOMERS" VALUES ('C002', 'Reliance Power', 'West', 'India');
INSERT INTO "ANALYTICS_DB"."CUSTOMERS" VALUES ('C003', 'Infosys Tech', 'South', 'India');
INSERT INTO "ANALYTICS_DB"."CUSTOMERS" VALUES ('C004', 'Wipro Group', 'South', 'India');
INSERT INTO "ANALYTICS_DB"."CUSTOMERS" VALUES ('C005', 'HDFC Bank Corp', 'West', 'India');

-- Populate Products
INSERT INTO "ANALYTICS_DB"."PRODUCTS" VALUES ('P001', 'Hydraulic Pump', 'Machinery', 45000.00);
INSERT INTO "ANALYTICS_DB"."PRODUCTS" VALUES ('P002', 'Turbine Rotor', 'Power Systems', 780000.00);
INSERT INTO "ANALYTICS_DB"."PRODUCTS" VALUES ('P003', 'AC Unit VRF', 'HVAC', 95000.00);
INSERT INTO "ANALYTICS_DB"."PRODUCTS" VALUES ('P004', 'PLC Controller', 'Electronics', 25000.00);
INSERT INTO "ANALYTICS_DB"."PRODUCTS" VALUES ('P005', 'Industrial Sensor', 'Electronics', 5000.00);

-- Populate Sales
INSERT INTO "ANALYTICS_DB"."SALES" VALUES ('S20260000001', 'C001', 'P001', 5, 225000.00, '2026-06-20');
INSERT INTO "ANALYTICS_DB"."SALES" VALUES ('S20260000002', 'C002', 'P002', 1, 780000.00, '2026-06-22');
INSERT INTO "ANALYTICS_DB"."SALES" VALUES ('S20260000003', 'C003', 'P003', 12, 1140000.00, '2026-06-24');
INSERT INTO "ANALYTICS_DB"."SALES" VALUES ('S20260000004', 'C004', 'P004', 10, 250000.00, '2026-06-15');
INSERT INTO "ANALYTICS_DB"."SALES" VALUES ('S20260000005', 'C005', 'P005', 50, 250000.00, '2026-06-18');
INSERT INTO "ANALYTICS_DB"."SALES" VALUES ('S20260000006', 'C001', 'P004', 4, 100000.00, '2026-06-19');
INSERT INTO "ANALYTICS_DB"."SALES" VALUES ('S20260000007', 'C003', 'P001', 2, 90000.00, '2026-06-21');
INSERT INTO "ANALYTICS_DB"."SALES" VALUES ('S20260000008', 'C005', 'P003', 4, 380000.00, '2026-06-23');`,

  calcview: `--======================================================================--
-- SAP HANA GRAPHICAL CALCULATION VIEW MODELING
-- View Name: sap.hana.analytics::CV_SALES_PERFORMANCE
-- Exposes: Aggregated and joined sales results for BI consumption
--======================================================================--

/*
  MODEL HIERARCHY (Graphical Modeler Nodes):
  
  [Semantics Node] Exposes Measures (SUM) and Attributes
        ▲
  [Aggregation Node] Performs SUM(SALES_AMOUNT) and SUM(QUANTITY)
        ▲
  [Join Node 2] Inner Join on CUSTOMER_ID between Join 1 and CUSTOMERS table
        ▲
  [Join Node 1] Inner Join on PRODUCT_ID between SALES (Projection) and PRODUCTS (Projection)
        ▲
  [Projection Node 1] Source: SALES table
  [Projection Node 2] Source: PRODUCTS table
  [Projection Node 3] Source: CUSTOMERS table
*/

-- SQL equivalent representing what SAP HANA executes under the hood 
-- when querying the graphical view CV_SALES_PERFORMANCE:

CREATE VIEW "_SYS_BIC"."sap.hana.analytics/CV_SALES_PERFORMANCE" AS
SELECT 
  t1."SALES_ID",
  t1."SALES_DATE",
  t1."QUANTITY",
  t1."SALES_AMOUNT",
  t2."PRODUCT_NAME",
  t2."CATEGORY",
  t2."UNIT_PRICE",
  t3."CUSTOMER_NAME",
  t3."REGION",
  t3."COUNTRY"
FROM "ANALYTICS_DB"."SALES" t1
INNER JOIN "ANALYTICS_DB"."PRODUCTS" t2 
  ON t1."PRODUCT_ID" = t2."PRODUCT_ID"
INNER JOIN "ANALYTICS_DB"."CUSTOMERS" t3 
  ON t1."CUSTOMER_ID" = t3."CUSTOMER_ID";`,

  reporting: `--======================================================================--
-- SQL REPORTING AND ANALYTICAL QUERY EXAMPLES
-- Run in SAP HANA Studio SQL Console
--======================================================================--

-- 1. Product Category Sales Performance Analysis
SELECT 
  "CATEGORY",
  SUM("QUANTITY") AS "TOTAL_QUANTITY",
  SUM("SALES_AMOUNT") AS "REVENUE"
FROM "_SYS_BIC"."sap.hana.analytics/CV_SALES_PERFORMANCE"
GROUP BY "CATEGORY"
ORDER BY "REVENUE" DESC;

-- 2. Customer Performance and Regional Revenue Breakdown
SELECT 
  "CUSTOMER_NAME",
  "REGION",
  SUM("SALES_AMOUNT") AS "TOTAL_REVENUE",
  RANK() OVER (ORDER BY SUM("SALES_AMOUNT") DESC) AS "RANK"
FROM "_SYS_BIC"."sap.hana.analytics/CV_SALES_PERFORMANCE"
GROUP BY "CUSTOMER_NAME", "REGION";

-- 3. Monthly Revenue Growth Trends
SELECT 
  YEAR("SALES_DATE") AS "YEAR",
  MONTH("SALES_DATE") AS "MONTH",
  SUM("SALES_AMOUNT") AS "MONTHLY_REVENUE"
FROM "_SYS_BIC"."sap.hana.analytics/CV_SALES_PERFORMANCE"
GROUP BY YEAR("SALES_DATE"), MONTH("SALES_DATE")
ORDER BY "YEAR", "MONTH";`
};
