const totalOrders = document.getElementById("totalOrders");
const totalSales = document.getElementById("totalSales");
const totalItemsSold = document.getElementById("totalItemsSold");

const generateButton = document.getElementById("generateReport");
const salesChart = document.getElementById("salesChart");
const productList = document.getElementById("productList");
const transactionTable = document.getElementById("transactionTable");

let currentTransactions = [];
const productImages = {
    "P001": "../../img/product/bag01.jpg",
    "P002": "../../img/product/bag02.jpg",
    "P003": "../../img/product/bag03.jpg",
    "P004": "../../img/product/bag04.jpg",
    "P005": "../../img/product/bag05.jpg",
    "P006": "../../img/product/bag06.jpg",
    "P007": "../../img/product/bag07.jpg",
    "P008": "../../img/product/bag08.jpg",
    "P009": "../../img/product/bag09.jpg",
    "P010": "../../img/product/bag10.jpg",
    "P011": "../../img/product/bag11.jpg",
    "P012": "../../img/product/bag12.jpg",
    "P013": "../../img/product/bag13.jpg",
    "P014": "../../img/product/bag14.jpg",
    "P015": "../../img/product/bag15.jpg",
    "P016": "../../img/product/bag16.jpg",
    "P017": "../../img/product/bag17.jpg",
    "P018": "../../img/product/bag18.jpg",
    "P019": "../../img/product/bag19.jpg",
    "P020": "../../img/product/bag20.jpg",
    "P021": "../../img/product/bag21.jpg",
    "P022": "../../img/product/bag22.jpg",
    "P023": "../../img/product/bag23.jpg",
    "P024": "../../img/product/bag24.jpg",
    "P025": "../../img/product/bag25.jpg"
};

// Format currency
function formatCurrency(amount) {
    return "RM" + Number(amount).toLocaleString("en-MY", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// Format date
function formatDate(dateString) {
    const [year, month, day] = dateString.split("-");

    const date = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
    );

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}


// Retrieve report data
async function loadReport() {

    try {

        // Get selected filter values
        const startDate = document.getElementById("report-period").value;
        const endDate = document.getElementById("report-end").value;

        const groupBy = document.getElementById("group-by").value;
        const paymentMethod = document.getElementById("payment-method").value;
        const orderStatus = document.getElementById("order-status").value;


        // Construct URL with filter parameters
        const params = new URLSearchParams({
            start_date: startDate,
            end_date: endDate,
            group_by: groupBy,
            payment_method: paymentMethod,
            order_status: orderStatus
        });


        // Fetch report data from PHP
        const response = await fetch(
            `../php/admin_reports.php?${params.toString()}`
        );

        const data = await response.json();
        currentTransactions = data.transactions;

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to generate report.");
        }


        // Update statistics
        totalOrders.textContent = data.total_orders;

        totalSales.textContent = formatCurrency(data.total_sales);

        totalItemsSold.textContent = data.total_items_sold;


        // Update remaining sections
        displaySalesChart(data.sales_trend);

        displayTopProducts(data.top_products);

        displayTransactions(data.transactions);


    } catch (error) {

        console.error("Error generating report:", error);

        alert("Unable to generate report. Please check the console.");

    }

}


// Display sales trend chart
function displaySalesChart(salesData) {

    const namespace = "http://www.w3.org/2000/svg";

    // Clear existing chart
    salesChart.innerHTML = "";

    const chartWidth = 435;
    const chartHeight = 150;

    const startX = 45;
    const startY = 15;
    const bottomY = 165;

    const values = salesData.map(item => Number(item.sales));

    const maxValue = Math.max(...values, 0);

    // Round chart maximum upwards
    const chartMax = maxValue === 0
        ? 100
        : Math.ceil(maxValue / 1000) * 1000;

    // Helper to create SVG elements
    function createSVGElement(tag, attributes) {

        const element = document.createElementNS(namespace, tag);

        Object.entries(attributes).forEach(([key, value]) => {
            element.setAttribute(key, value);
        });

        salesChart.appendChild(element);

        return element;
    }


    // Draw horizontal grid lines and Y-axis labels
    for (let i = 0; i <= 5; i++) {

        const y = startY + (i * 30);
        const value = chartMax - (i * chartMax / 5);

        createSVGElement("line", {
            x1: startX,
            y1: y,
            x2: 480,
            y2: y
        });

        const label = createSVGElement("text", {
            x: 20,
            y: y + 3,
            class: "chart-label"
        });

        label.textContent = Math.round(value).toLocaleString("en-MY");
    }


    // Handle empty data
    if (salesData.length === 0) {

        const message = createSVGElement("text", {
            x: 250,
            y: 90,
            "text-anchor": "middle",
            class: "chart-label"
        });

        message.textContent = "No sales data available";

        return;
    }


    // Calculate coordinates for each data point
    const points = salesData.map((item, index) => {

        const x = salesData.length === 1
            ? startX
            : startX + (index / (salesData.length - 1)) * chartWidth;

        const y = bottomY -
            (Number(item.sales) / chartMax) * chartHeight;

        return {
            x,
            y,
            label: item.period
        };

    });


    // Generate line path
    const linePath = points.map((point, index) => {

        return `${index === 0 ? "M" : "L"}${point.x} ${point.y}`;

    }).join(" ");


    // Generate shaded area
    const areaPath = `
        ${linePath}
        L${points[points.length - 1].x} ${bottomY}
        L${points[0].x} ${bottomY}
        Z
    `;


    createSVGElement("path", {
        class: "chart-area",
        d: areaPath
    });

    createSVGElement("path", {
        class: "chart-line",
        d: linePath
    });


    // Draw data points
    points.forEach(point => {

        createSVGElement("circle", {
            cx: point.x,
            cy: point.y,
            r: 3
        });

    });


    // Display up to 7 X-axis labels
    const labelCount = Math.min(points.length, 7);

    for (let i = 0; i < labelCount; i++) {

        const index = labelCount === 1
            ? 0
            : Math.round(i * (points.length - 1) / (labelCount - 1));

        const point = points[index];

        const label = createSVGElement("text", {
            x: point.x,
            y: 185,
            class: "chart-label",
            "text-anchor": "middle"
        });

        label.textContent = point.label;

    }

}


// Display top selling products
function displayTopProducts(products) {
    
    productList.innerHTML = "";

    if (products.length === 0) {

        productList.textContent = "No products sold in this period.";

        return;
    }


    products.forEach((product, index) => {
        

        const card = document.createElement("div");
        card.className = "top-product-card";


        const imageContainer = document.createElement("div");
        imageContainer.className = "product-image";

        const image = document.createElement("img");

        // Assign image based on Product ID
        image.src = productImages[product.Product_ID] ||
                    "../../img/bag.jpg";
                    
        image.alt = product.Product_Name;

        imageContainer.appendChild(image);


        const details = document.createElement("div");
        details.className = "product-details";


        const name = document.createElement("p");
        name.className = "product-name";
        name.textContent = product.Product_Name;


        const units = document.createElement("h3");
        units.textContent = `${product.units_sold} units`;


        const description = document.createElement("p");
        description.textContent = "Sold during selected period";


        const revenue = document.createElement("small");
        revenue.textContent = `${formatCurrency(product.revenue)} revenue`;


        details.appendChild(name);
        details.appendChild(units);
        details.appendChild(description);
        details.appendChild(revenue);


        card.appendChild(imageContainer);
        card.appendChild(details);

        productList.appendChild(card);

    });

}


// Display transactions
function displayTransactions(transactions) {

    transactionTable.innerHTML = "";

    if (transactions.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "No transactions found.";

        row.appendChild(cell);
        transactionTable.appendChild(row);

        return;
    }


    transactions.forEach(transaction => {

        const row = document.createElement("tr");


        const paymentID = document.createElement("td");
        paymentID.textContent = transaction.Payment_ID;


        const orderID = document.createElement("td");
        orderID.textContent = transaction.Order_ID;


        const userID = document.createElement("td");
        userID.textContent = transaction.User_ID;


        const date = document.createElement("td");
        date.textContent = formatDate(transaction.Payment_Date);


        const method = document.createElement("td");

        const methodNames = {
            "Credit Card": "Debit/Credit Card",
            "Debit Card": "Debit/Credit Card",
            "FPX": "Online Banking",
            "GrabPay": "E-Wallet",
            "Boost": "E-Wallet",
            "Touch n Go": "E-Wallet"
        };

        method.textContent =
            methodNames[transaction.Payment_Method] ||
            transaction.Payment_Method;


        const amount = document.createElement("td");
        amount.textContent = formatCurrency(transaction.Amount);


        const status = document.createElement("td");

        const statusNames = {
            "Paid": "Completed",
            "Pending": "Pending",
            "Refunded": "Refunded"
        };

        status.textContent =
            statusNames[transaction.Payment_Status] ||
            transaction.Payment_Status;

        // Apply existing status styling
        status.className = transaction.Payment_Status.toLowerCase();


        row.appendChild(paymentID);
        row.appendChild(orderID);
        row.appendChild(userID);
        row.appendChild(date);
        row.appendChild(method);
        row.appendChild(amount);
        row.appendChild(status);

        transactionTable.appendChild(row);

    });

}

function exportCSV() {

    if (currentTransactions.length === 0) {
        alert("There are no transactions to export.");
        return;
    }

    // CSV column headings
    const headers = [
        "Payment ID",
        "Order ID",
        "User ID",
        "Payment Date",
        "Payment Method",
        "Total",
        "Status"
    ];

    // Convert transaction data into CSV rows
    const rows = currentTransactions.map(transaction => {

        const status = transaction.Payment_Status === "Paid"
            ? "Completed"
            : transaction.Payment_Status;

        const methodNames = {
            "Credit Card": "Debit/Credit Card",
            "Debit Card": "Debit/Credit Card",
            "FPX": "Online Banking",
            "GrabPay": "E-Wallet",
            "Boost": "E-Wallet",
            "Touch n Go": "E-Wallet"
        };

        return [
            transaction.Payment_ID,
            transaction.Order_ID,
            transaction.User_ID,
            formatDate(transaction.Payment_Date),
            methodNames[transaction.Payment_Method] ||
                transaction.Payment_Method,
            Number(transaction.Amount).toFixed(2),
            status
        ];

    });

    // Escape special characters for CSV
    function escapeCSV(value) {

        let text = String(value ?? "");

        // Prevent spreadsheet formula injection
        if (/^[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    }

    // Combine headers and rows
    const csvContent = [headers, ...rows]
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");

    // Add UTF-8 BOM for Excel compatibility
    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    // Download CSV file
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "Bagus_Transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

}

function exportPDF() {

    if (currentTransactions.length === 0) {
        alert("There are no transactions to export.");
        return;
    }

    // Create PDF document
    const { jsPDF } = window.jspdf;

    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
    });

    // Report title
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");

    doc.text("BAGUS - TRANSACTION REPORT", 14, 18);

    // Report period
    const startDate = document.getElementById("report-period").value;
    const endDate = document.getElementById("report-end").value;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    doc.text(
        `Report Period: ${startDate} to ${endDate}`,
        14,
        26
    );

    doc.text(
        `Total Transactions: ${currentTransactions.length}`,
        14,
        32
    );

    // Prepare transaction data
    const rows = currentTransactions.map(transaction => {

        const status = transaction.Payment_Status === "Paid"
            ? "Completed"
            : transaction.Payment_Status;

        const methodNames = {
            "Credit Card": "Debit/Credit Card",
            "Debit Card": "Debit/Credit Card",
            "FPX": "Online Banking",
            "GrabPay": "E-Wallet",
            "Boost": "E-Wallet",
            "Touch n Go": "E-Wallet"
        };

        return [
            transaction.Payment_ID,
            transaction.Order_ID,
            transaction.User_ID,
            formatDate(transaction.Payment_Date),
            methodNames[transaction.Payment_Method] ||
                transaction.Payment_Method,
            formatCurrency(transaction.Amount),
            status
        ];

    });

    // Generate PDF table
    doc.autoTable({

        startY: 38,

        head: [[
            "Payment ID",
            "Order ID",
            "User ID",
            "Payment Date",
            "Payment Method",
            "Total",
            "Status"
        ]],

        body: rows,

        theme: "grid",

        styles: {
            fontSize: 8,
            cellPadding: 3
        },

        headStyles: {
            fillColor: [201, 130, 141],
            textColor: [33, 6, 7],
            fontStyle: "bold"
        },

        alternateRowStyles: {
            fillColor: [248, 243, 240]
        },

        margin: {
            left: 14,
            right: 14
        }

    });

    // Download PDF
    doc.save("Bagus_Transactions.pdf");

}

// Generate report when button is clicked
generateButton.addEventListener("click", loadReport);

document.getElementById("exportCSV")
    .addEventListener("click", exportCSV);

document.getElementById("exportPDF")
    .addEventListener("click", exportPDF);

// Load initial report when page opens
loadReport();