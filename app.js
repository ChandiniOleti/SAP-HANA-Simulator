// Mock HANA Database tables
const DB = {
  CUSTOMERS: [
    { CUSTOMER_ID: 'C001', CUSTOMER_NAME: 'TATA Motors', REGION: 'North', COUNTRY: 'India' },
    { CUSTOMER_ID: 'C002', CUSTOMER_NAME: 'Reliance Power', REGION: 'West', COUNTRY: 'India' },
    { CUSTOMER_ID: 'C003', CUSTOMER_NAME: 'Infosys Tech', REGION: 'South', COUNTRY: 'India' },
    { CUSTOMER_ID: 'C004', CUSTOMER_NAME: 'Wipro Group', REGION: 'South', COUNTRY: 'India' },
    { CUSTOMER_ID: 'C005', CUSTOMER_NAME: 'HDFC Bank Corp', REGION: 'West', COUNTRY: 'India' }
  ],
  PRODUCTS: [
    { PRODUCT_ID: 'P001', PRODUCT_NAME: 'Hydraulic Pump', CATEGORY: 'Machinery', UNIT_PRICE: 45000.00 },
    { PRODUCT_ID: 'P002', PRODUCT_NAME: 'Turbine Rotor', CATEGORY: 'Power Systems', UNIT_PRICE: 780000.00 },
    { PRODUCT_ID: 'P003', PRODUCT_NAME: 'AC Unit VRF', CATEGORY: 'HVAC', UNIT_PRICE: 95000.00 },
    { PRODUCT_ID: 'P004', PRODUCT_NAME: 'PLC Controller', CATEGORY: 'Electronics', UNIT_PRICE: 25000.00 },
    { PRODUCT_ID: 'P005', PRODUCT_NAME: 'Industrial Sensor', CATEGORY: 'Electronics', UNIT_PRICE: 5000.00 }
  ],
  SALES: [
    { SALES_ID: 'S20260000001', CUSTOMER_ID: 'C001', PRODUCT_ID: 'P001', QUANTITY: 5, SALES_AMOUNT: 225000.00, SALES_DATE: '2026-06-20' },
    { SALES_ID: 'S20260000002', CUSTOMER_ID: 'C002', PRODUCT_ID: 'P002', QUANTITY: 1, SALES_AMOUNT: 780000.00, SALES_DATE: '2026-06-22' },
    { SALES_ID: 'S20260000003', CUSTOMER_ID: 'C003', PRODUCT_ID: 'P003', QUANTITY: 12, SALES_AMOUNT: 1140000.00, SALES_DATE: '2026-06-24' },
    { SALES_ID: 'S20260000004', CUSTOMER_ID: 'C004', PRODUCT_ID: 'P004', QUANTITY: 10, SALES_AMOUNT: 250000.00, SALES_DATE: '2026-06-15' },
    { SALES_ID: 'S20260000005', CUSTOMER_ID: 'C005', PRODUCT_ID: 'P005', QUANTITY: 50, SALES_AMOUNT: 250000.00, SALES_DATE: '2026-06-18' },
    { SALES_ID: 'S20260000006', CUSTOMER_ID: 'C001', PRODUCT_ID: 'P004', QUANTITY: 4, SALES_AMOUNT: 100000.00, SALES_DATE: '2026-06-19' },
    { SALES_ID: 'S20260000007', CUSTOMER_ID: 'C003', PRODUCT_ID: 'P001', QUANTITY: 2, SALES_AMOUNT: 90000.00, SALES_DATE: '2026-06-21' },
    { SALES_ID: 'S20260000008', CUSTOMER_ID: 'C005', PRODUCT_ID: 'P003', QUANTITY: 4, SALES_AMOUNT: 380000.00, SALES_DATE: '2026-06-23' }
  ]
};

// Joined base view definition for "CV_SALES_PERFORMANCE" representation
function getCalculationViewData() {
  return DB.SALES.map(sale => {
    const prod = DB.PRODUCTS.find(p => p.PRODUCT_ID === sale.PRODUCT_ID);
    const cust = DB.CUSTOMERS.find(c => c.CUSTOMER_ID === sale.CUSTOMER_ID);
    return {
      SALES_ID: sale.SALES_ID,
      SALES_DATE: sale.SALES_DATE,
      QUANTITY: sale.QUANTITY,
      SALES_AMOUNT: sale.SALES_AMOUNT,
      PRODUCT_NAME: prod ? prod.PRODUCT_NAME : 'Unknown',
      CATEGORY: prod ? prod.CATEGORY : 'Unknown',
      UNIT_PRICE: prod ? prod.UNIT_PRICE : 0.00,
      CUSTOMER_NAME: cust ? cust.CUSTOMER_NAME : 'Unknown',
      REGION: cust ? cust.REGION : 'Unknown',
      COUNTRY: cust ? cust.COUNTRY : 'Unknown'
    };
  });
}

// Global Chart References
let categoryChart, customerChart, trendChart;

// Modeler Node Metadata
const MODELER_NODES = {
  semantics: {
    title: "Semantics Node",
    details: "The top-most node in the calculation view. Exposes fields to the reporting layer. Consumed by analytical clients (SAP Analytics Cloud, Excel). Specifies which fields are Measures (numeric values for math) and Attributes (dimension fields for grouping).",
    fields: ["Measures: QUANTITY, SALES_AMOUNT", "Attributes: SALES_ID, SALES_DATE, PRODUCT_NAME, CATEGORY, CUSTOMER_NAME, REGION, COUNTRY"]
  },
  aggregation: {
    title: "Aggregation Node",
    details: "Summarizes (aggregates) the output from the underlying Join node. In this node, SALES_AMOUNT and QUANTITY are set to auto-sum dynamically based on the dimensions selected in the reporting query.",
    fields: ["Aggregated Columns: SUM(SALES_AMOUNT) as SALES_AMOUNT, SUM(QUANTITY) as QUANTITY", "Grouped By: Customer, Product, Region, Date"]
  },
  join2: {
    title: "Join_Customer (Inner Join Node)",
    details: "Joins the result of Join_Product (Sales + Product metadata) with the CUSTOMERS master data table to append customer details.",
    fields: ["Join Type: Inner Join", "Join Key: Join_Product.CUSTOMER_ID = CUSTOMERS.CUSTOMER_ID", "Fields Added: CUSTOMER_NAME, REGION, COUNTRY"]
  },
  join1: {
    title: "Join_Product (Inner Join Node)",
    details: "Joins the Proj_Sales projection node with the Proj_Products projection node to lookup product categories and names.",
    fields: ["Join Type: Inner Join", "Join Key: SALES.PRODUCT_ID = PRODUCTS.PRODUCT_ID", "Fields Added: PRODUCT_NAME, CATEGORY, UNIT_PRICE"]
  },
  proj_sales: {
    title: "Proj_Sales (Projection Node)",
    details: "Exposes the fields from the SALES fact table (SAD_SALES). Projects columns: SALES_ID, CUSTOMER_ID, PRODUCT_ID, QUANTITY, SALES_AMOUNT, SALES_DATE.",
    fields: ["Source: ANALYTICS_DB.SALES", "Columns Exposed: 6 Fields"]
  },
  proj_products: {
    title: "Proj_Products (Projection Node)",
    details: "Exposes master data fields from the PRODUCTS table. Filters or project columns needed for lookups.",
    fields: ["Source: ANALYTICS_DB.PRODUCTS", "Columns Exposed: PRODUCT_ID, PRODUCT_NAME, CATEGORY, UNIT_PRICE"]
  },
  proj_customers: {
    title: "Proj_Customers (Projection Node)",
    details: "Exposes master data fields from the CUSTOMERS database table.",
    fields: ["Source: ANALYTICS_DB.CUSTOMERS", "Columns Exposed: CUSTOMER_ID, CUSTOMER_NAME, REGION, COUNTRY"]
  }
};

// Start App
document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  initDashboardKPIs();
  initDashboardCharts();
  setupCodeTabs();
  
  // Run default query in console
  runActiveSQL();
});

// Viewport & Dashboard tab selectors navigation
function setupNavigation() {
  // LEFT COLUMN TABS (SQL Console / Modeler)
  const tabSql = document.getElementById("tab-sql-console");
  const tabModeler = document.getElementById("tab-view-modeler");
  const conSql = document.getElementById("content-sql-console");
  const conModeler = document.getElementById("content-view-modeler");

  tabSql.addEventListener("click", () => {
    tabSql.classList.add("active");
    tabModeler.classList.remove("active");
    conSql.classList.remove("hidden");
    conModeler.classList.add("hidden");
  });

  tabModeler.addEventListener("click", () => {
    tabModeler.classList.add("active");
    tabSql.classList.remove("active");
    conModeler.classList.remove("hidden");
    conSql.classList.add("hidden");
  });

  // RIGHT COLUMN TABS (Dashboard / Code)
  const tabBi = document.getElementById("tab-bi-dashboard");
  const tabCode = document.getElementById("tab-hana-code");
  const conBi = document.getElementById("content-bi-dashboard");
  const conCode = document.getElementById("content-hana-code");

  tabBi.addEventListener("click", () => {
    tabBi.classList.add("active");
    tabCode.classList.remove("active");
    conBi.classList.remove("hidden");
    conCode.classList.add("hidden");
  });

  tabCode.addEventListener("click", () => {
    tabCode.classList.add("active");
    tabBi.classList.remove("active");
    conCode.classList.remove("hidden");
    conBi.classList.add("hidden");
  });

  // SQL Console Trigger
  document.getElementById("btn-run-sql").addEventListener("click", runActiveSQL);
}

// Leaf Nodes Sidebar selection
window.loadTableSchema = function(tableName) {
  const queryBox = document.getElementById("sql-query-input");
  queryBox.value = `SELECT * FROM "ANALYTICS_DB"."${tableName}";`;
  
  // Switch to SQL Console tab
  document.getElementById("tab-sql-console").click();
  runActiveSQL();
};

window.loadCalculationView = function() {
  const queryBox = document.getElementById("sql-query-input");
  queryBox.value = `SELECT 
  "CATEGORY",
  SUM("QUANTITY") AS "TOTAL_QTY",
  SUM("SALES_AMOUNT") AS "REVENUE"
FROM "_SYS_BIC"."sap.hana.analytics/CV_SALES_PERFORMANCE"
GROUP BY "CATEGORY"
ORDER BY "REVENUE" DESC;`;
  
  document.getElementById("tab-sql-console").click();
  runActiveSQL();
};

// SQL engine simulation
function runActiveSQL() {
  const queryText = document.getElementById("sql-query-input").value;
  const resultsTable = document.getElementById("results-output-table");
  const rowsCountBadge = document.getElementById("rows-count");
  
  const headersContainer = resultsTable.querySelector("thead");
  const bodyContainer = resultsTable.querySelector("tbody");
  
  headersContainer.innerHTML = "";
  bodyContainer.innerHTML = "";
  
  try {
    const results = parseAndExecuteQuery(queryText);
    rowsCountBadge.textContent = `${results.length} Rows`;

    if (results.length === 0) {
      bodyContainer.innerHTML = '<tr><td style="color:#64748b;text-align:center;">Empty dataset returned.</td></tr>';
      return;
    }

    // Build Headers
    const headers = Object.keys(results[0]);
    const trHeader = document.createElement("tr");
    headers.forEach(h => {
      const th = document.createElement("th");
      th.textContent = h;
      trHeader.appendChild(th);
    });
    headersContainer.appendChild(trHeader);

    // Build Data Rows
    results.forEach(row => {
      const tr = document.createElement("tr");
      headers.forEach(h => {
        const td = document.createElement("td");
        let val = row[h];
        if (typeof val === 'number') {
          if (h.includes("REVENUE") || h.includes("AMOUNT") || h.includes("PRICE") || h.includes("TOTAL")) {
            td.textContent = "₹" + val.toLocaleString('en-IN', { minimumFractionDigits: 2 });
            td.style.color = "var(--hana-green)";
          } else {
            td.textContent = val;
          }
        } else {
          td.textContent = val;
        }
        tr.appendChild(td);
      });
      bodyContainer.appendChild(tr);
    });
  } catch (err) {
    rowsCountBadge.textContent = "ERROR";
    headersContainer.innerHTML = '<tr><th style="color:#ef4444;">SQL Syntax Error</th></tr>';
    bodyContainer.innerHTML = `<tr><td style="color:#ef4444;font-family:var(--font-family-mono);">${err.message}</td></tr>`;
  }
}

// Basic parser logic for simulation
function parseAndExecuteQuery(sql) {
  const clean = sql.replace(/\s+/g, " ").trim();
  
  // 1. SELECT * FROM Table
  if (/^select \* from "ANALYTICS_DB"\."(CUSTOMERS|PRODUCTS|SALES)"/i.test(clean)) {
    const match = clean.match(/^select \* from "ANALYTICS_DB"\."(CUSTOMERS|PRODUCTS|SALES)"/i);
    const table = match[1];
    return DB[table];
  }

  // 2. View Performance Category Query
  if (clean.includes("CV_SALES_PERFORMANCE") && clean.includes("CATEGORY") && clean.includes("SUM")) {
    const viewData = getCalculationViewData();
    // Group by Category
    const summary = {};
    viewData.forEach(row => {
      const cat = row.CATEGORY;
      if (!summary[cat]) {
        summary[cat] = { CATEGORY: cat, TOTAL_QTY: 0, REVENUE: 0.00 };
      }
      summary[cat].TOTAL_QTY += row.QUANTITY;
      summary[cat].REVENUE += row.SALES_AMOUNT;
    });
    
    return Object.values(summary).sort((a, b) => b.REVENUE - a.REVENUE);
  }

  // 3. View Customer performance query
  if (clean.includes("CV_SALES_PERFORMANCE") && clean.includes("CUSTOMER_NAME") && clean.includes("REGION")) {
    const viewData = getCalculationViewData();
    // Group by Customer and Region
    const summary = {};
    viewData.forEach(row => {
      const key = `${row.CUSTOMER_NAME}-${row.REGION}`;
      if (!summary[key]) {
        summary[key] = { CUSTOMER_NAME: row.CUSTOMER_NAME, REGION: row.REGION, TOTAL_REVENUE: 0.00 };
      }
      summary[key].TOTAL_REVENUE += row.SALES_AMOUNT;
    });
    return Object.values(summary).sort((a, b) => b.TOTAL_REVENUE - a.TOTAL_REVENUE);
  }

  // 4. General Product Query
  if (clean.includes("CV_SALES_PERFORMANCE") && clean.includes("PRODUCT_NAME")) {
    const viewData = getCalculationViewData();
    const summary = {};
    viewData.forEach(row => {
      const pName = row.PRODUCT_NAME;
      if (!summary[pName]) {
        summary[pName] = { PRODUCT_NAME: pName, TOTAL_SALES: 0.00 };
      }
      summary[pName].TOTAL_SALES += row.SALES_AMOUNT;
    });
    return Object.values(summary);
  }

  // Throw Error for unsupported simulations
  throw new Error(`Simulation Engine only supports queries on schemas ANALYTICS_DB (CUSTOMERS, PRODUCTS, SALES) or CV_SALES_PERFORMANCE. Check syntax.`);
}

// Modeler interactive canvas
window.showNodeDetails = function(nodeKey) {
  const node = MODELER_NODES[nodeKey];
  if (!node) return;

  const container = document.getElementById("modeler-details-content");
  container.innerHTML = `
    <h4 style="color:#ffffff; font-weight:600; font-size:0.9rem; margin-bottom:6px;">${node.title}</h4>
    <p style="margin-bottom:8px; line-height:1.4;">${node.details}</p>
    <strong style="color:var(--hana-accent); font-size:0.75rem;">Exposed Fields / Node Keys:</strong>
    <ul style="margin-top:4px;">
      ${node.fields.map(f => `<li>${f}</li>`).join('')}
    </ul>
  `;
};

// Initial Dashboard KPIs
function initDashboardKPIs() {
  const viewData = getCalculationViewData();
  
  let totalRevenue = 0;
  let totalVolume = 0;
  const customersSet = new Set();

  viewData.forEach(row => {
    totalRevenue += row.SALES_AMOUNT;
    totalVolume += row.QUANTITY;
    customersSet.add(row.CUSTOMER_NAME);
  });

  document.getElementById("kpi-revenue").textContent = "₹" + totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  document.getElementById("kpi-volume").textContent = totalVolume.toLocaleString();
  document.getElementById("kpi-customers").textContent = customersSet.size;
}

// Render Dashboard Visualizations
function initDashboardCharts() {
  const viewData = getCalculationViewData();

  // Aggregate Category Data
  const categories = {};
  viewData.forEach(row => {
    categories[row.CATEGORY] = (categories[row.CATEGORY] || 0) + row.SALES_AMOUNT;
  });

  // Aggregate Customer Data
  const customers = {};
  viewData.forEach(row => {
    customers[row.CUSTOMER_NAME] = (customers[row.CUSTOMER_NAME] || 0) + row.SALES_AMOUNT;
  });

  // Aggregate Trend Data
  const trends = {
    '2026-06-15': 250000,
    '2026-06-18': 250000,
    '2026-06-19': 100000,
    '2026-06-20': 225000,
    '2026-06-21': 90000,
    '2026-06-22': 780000,
    '2026-06-23': 380000,
    '2026-06-24': 1140000
  };

  // 1. Category Chart
  const ctxCat = document.getElementById('categoryChart').getContext('2d');
  categoryChart = new Chart(ctxCat, {
    type: 'bar',
    data: {
      labels: Object.keys(categories),
      datasets: [{
        label: 'Revenue (INR)',
        data: Object.values(categories),
        backgroundColor: [
          'rgba(56, 189, 248, 0.65)',
          'rgba(52, 211, 153, 0.65)',
          'rgba(192, 132, 252, 0.65)',
          'rgba(251, 146, 60, 0.65)'
        ],
        borderColor: [
          '#0284c7',
          '#059669',
          '#7c3aed',
          '#ea580c'
        ],
        borderWidth: 1.5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { font: { family: 'Outfit' } }
        },
        x: {
          ticks: { font: { family: 'Outfit' } }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });

  // 2. Customer Chart
  const ctxCust = document.getElementById('customerChart').getContext('2d');
  customerChart = new Chart(ctxCust, {
    type: 'doughnut',
    data: {
      labels: Object.keys(customers),
      datasets: [{
        data: Object.values(customers),
        backgroundColor: [
          'rgba(56, 189, 248, 0.6)',
          'rgba(52, 211, 153, 0.6)',
          'rgba(192, 132, 252, 0.6)',
          'rgba(251, 146, 60, 0.6)',
          'rgba(244, 63, 94, 0.6)'
        ],
        borderColor: '#ffffff',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { font: { family: 'Outfit', size: 10 } }
        }
      }
    }
  });

  // 3. Trend Chart
  const ctxTrend = document.getElementById('trendChart').getContext('2d');
  trendChart = new Chart(ctxTrend, {
    type: 'line',
    data: {
      labels: Object.keys(trends).map(d => d.substring(5)), // MM-DD
      datasets: [{
        label: 'Daily Revenue',
        data: Object.values(trends),
        backgroundColor: 'rgba(56, 189, 248, 0.1)',
        borderColor: '#38bdf8',
        borderWidth: 3,
        fill: true,
        tension: 0.3,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#38bdf8',
        pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { font: { family: 'Outfit' } }
        },
        x: {
          ticks: { font: { family: 'Outfit' } }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

// Code Snippet Highlighter
function setupCodeTabs() {
  const tabs = document.querySelectorAll("#content-hana-code .code-tab-btn");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      const snippetKey = tab.getAttribute("data-snippet");
      loadAndHighlightSQL(snippetKey);
    });
  });
  loadAndHighlightSQL("ddl");
}

function loadAndHighlightSQL(key) {
  let code = HANA_CODE_SNIPPETS[key] || "";
  const codeDisplay = document.getElementById("hana-code-display");
  const tipText = document.getElementById("hana-tip-text");

  // Clean HTML
  code = code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const keywords = [
    "CREATE", "COLUMN", "TABLE", "SCHEMA", "PRIMARY KEY", "FOREIGN KEY", "REFERENCES", "INSERT", "INTO",
    "VALUES", "SELECT", "FROM", "INNER JOIN", "ON", "GROUP BY", "ORDER BY", "DESC", "SUM", "RANK", "OVER",
    "AS", "VIEW", "BY", "YEAR", "MONTH", "NVARCHAR", "DECIMAL", "INTEGER", "DATE", "NOT NULL"
  ];
  keywords.sort((a, b) => b.length - a.length);

  const lines = code.split("\n");
  const processed = lines.map(line => {
    // Comment check
    if (line.trim().startsWith("--") || line.trim().startsWith("&#45;&#45;") || line.trim().startsWith("/*") || line.trim().startsWith("*")) {
      return `<span class="sql-comment">${line}</span>`;
    }

    // Highlight strings
    let codePart = line.replace(/('[^']*')/g, '<span class="sql-string">$1</span>');
    codePart = codePart.replace(/("[^"]*")/g, '<span class="sql-type">$1</span>');

    // Highlight Keywords
    keywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'gi');
      codePart = codePart.replace(regex, match => `<span class="sql-keyword">${match.toUpperCase()}</span>`);
    });

    // Numbers
    codePart = codePart.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="sql-number">$1</span>');

    return codePart;
  });

  const tips = {
    ddl: "DDL (Data Definition Language) creates schemas and tables. Real column tables compress data and allow lightning-fast scanning in HANA.",
    dml: "DML (Data Manipulation Language) seeds data. Column tables allow inserting records dynamically, which are kept in delta memory before being merged into main storage.",
    calcview: "A Calculation View behaves like a virtual view, aggregating transaction data from underlying projection/join trees without duplicating physical table records in RAM.",
    reporting: "Analytical SQL queries consume Calculation Views. Standard functions like SUM or SQL Window functions (like RANK OVER) run entirely in-memory for immediate responses."
  };

  codeDisplay.innerHTML = processed.join("\n");
  tipText.textContent = tips[key];
}
