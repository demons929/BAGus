const productContainer = document.getElementById("productContainer");
let allProducts = [];
let selectedCategory = "all";
let ascending = true;

async function loadProducts(){
    try{
        const response = await fetch("../php/admin_products.php");
        const data = await response.json();

        if(!data.success){
            console.error(data.message);
            return;
        }

        allProducts = data.products;
        applyFilters();

    }catch(error){
        console.error("Failed to load products:", error);
    }
}

function displayProducts(products){

    productContainer.innerHTML = "";

    products.forEach(product => {

        const card = document.createElement("div");
        card.classList.add("product-card");

        card.innerHTML = `
            <img src="../../img/bag.jpg" alt="bag">

            <div class="product-card-details">
                <h3>${product.Product_Name}</h3>

                <p>${product.Product_Category}</p>

                <div class="more-options">
                    <h3>RM${Number(product.Product_Price).toFixed(2)}</h3>
                    <span>[T]</span>
                </div>

                <p>Stock: ${product.Stock_Quantity}</p>
            </div>
        `;

        productContainer.appendChild(card);
    });

    document.getElementById("productCount").textContent =
        products.length;
}
loadProducts();

// Category filtering
const categoryButtons = document.querySelectorAll(
    ".button-rows button[data-category]"
);

categoryButtons.forEach(button => {

    button.addEventListener("click", () => {

        categoryButtons.forEach(btn =>
            btn.classList.remove("active-button")
        );

        button.classList.add("active-button");

        selectedCategory = button.dataset.category;

        applyFilters();
    });
});

// Price sorting
document.getElementById("sortPrice").addEventListener("click", () => {

    ascending = !ascending;

    document.getElementById("sortPrice").textContent =
        ascending ? "$ Low - High" : "$ High - Low";

    applyFilters();
});

function applyFilters(){

    // 1. Filter by category
    let filteredProducts;

    if(selectedCategory === "all"){
        filteredProducts = [...allProducts];
    }else{
        filteredProducts = allProducts.filter(product =>
            product.Product_Category === selectedCategory
        );
    }

    // 2. Sort by price
    filteredProducts.sort((a, b) => {

        if(ascending){
            return Number(a.Product_Price) - Number(b.Product_Price);
        }else{
            return Number(b.Product_Price) - Number(a.Product_Price);
        }

    });

    // 3. Display the final result
    displayProducts(filteredProducts);
}
