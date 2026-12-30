const productContainer = document.getElementById("productContainer");
let allProducts = [];
let selectedCategory = "all";
let ascending = true;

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
           <img src="${productImages[product.Product_ID] || '../../img/bag.jpg'}"
                alt="${product.Product_Name}">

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
