const orderTable = document.getElementById("orderTable");

async function loadDashBoard(){
    try{
        const response = await fetch("../php/admin_dashboard.php");
        const data  = await response.json();
        document.getElementById("totalOrders").textContent = data.total_orders;
        document.getElementById("totalSales").textContent = "RM" + data.total_sales;
        document.getElementById("registeredUsers").textContent = data.registered_users;

        displayOrders(data.orders);
        applyStatusStyles();

        console.log("Status function:", typeof applyStatusStyles);
        console.log("Status elements:", document.querySelectorAll(".status-text").length);

    }catch(error){
        console.error("Failed to load orders: ", error);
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

loadDashBoard();