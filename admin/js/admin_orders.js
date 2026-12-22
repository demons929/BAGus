const orderTable = document.getElementById("orderTable");
const totalOrders = document.getElementById("totalOrders");

// Retrieve order data from PHP
async function loadOrders(params) {
    try{
        const response = await fetch("../php/admin_page.php");

        const data = await response.json();

        // Update total orders
        totalOrders.textContent = data.total_orders;

        // Display orders
        displayOrders(data.orders);
        applyStatusStyles();

    }catch(error){
        console.error("Failed to load orders:", error);
    }
}

// Generate table rows
function displayOrders(orders){
    orderTable.innerHTML = "";

    orders.forEach(order => {
        const row = document.createElement("tr");
        
        row.innerHTML = `
        <td>#${order.Order_ID}</td>
        <td>${Number(order.Total_Amount).toFixed(2)}</td>
        <td>
            <span class="status-text">
                ${order.Order_Status === "Completed" ? "Delivered": order.Order_Status}
            </span>
        </td>
        <td>View</td>`;
        

        orderTable.appendChild(row);
    });
}

loadOrders();