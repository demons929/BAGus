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
                    <button class="delete-product-btn"
                            data-id="${product.Product_ID}"
                            title="Delete Product">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>

                <p>Stock: ${product.Stock_Quantity}</p>

                <button class="edit-product-btn"
                        data-id="${product.Product_ID}">
                    Edit
                </button>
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

// =========================================
// ADD PRODUCT MODAL
// =========================================

const addProductBtn = document.getElementById("addProductBtn");
const addProductModal = document.getElementById("addProductModal");
const closeModal = document.getElementById("closeModal");
const cancelAddProduct = document.getElementById("cancelAddProduct");
const addProductForm = document.getElementById("addProductForm");

// Open modal
addProductBtn.addEventListener("click", () => {
    addProductModal.style.display = "flex";
});

// Close modal
function closeProductModal(){
    addProductModal.style.display = "none";
    addProductForm.reset();
}

closeModal.addEventListener("click", closeProductModal);
cancelAddProduct.addEventListener("click", closeProductModal);

// Close when clicking outside the form
addProductModal.addEventListener("click", (event) => {
    if(event.target === addProductModal){
        closeProductModal();
    }
});


// =========================================
// CREATE PRODUCT
// =========================================

addProductForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const productData = {
        Product_ID: document.getElementById("productID").value.trim(),
        Product_Name: document.getElementById("productName").value.trim(),
        Product_Category: document.getElementById("productCategory").value,
        Product_Description: document.getElementById("productDescription").value.trim(),
        Product_Price: document.getElementById("productPrice").value,
        Stock_Quantity: document.getElementById("productStock").value
    };

    try{

        const response = await fetch("../php/admin_add_product.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(productData)
        });

        const data = await response.json();

        if(!response.ok || !data.success){
            throw new Error(data.message || "Failed to add product.");
        }

        alert("Product added successfully!");

        closeProductModal();

        // Reload products from database
        await loadProducts();

    }catch(error){

        console.error("Error adding product:", error);
        alert(error.message);

    }

});

// =========================================
// EDIT PRODUCT MODAL
// =========================================

const editProductModal = document.getElementById("editProductModal");
const editProductForm = document.getElementById("editProductForm");

const closeEditModal = document.getElementById("closeEditModal");
const cancelEditProduct = document.getElementById("cancelEditProduct");

// Open Edit Modal
productContainer.addEventListener("click", (event) => {

    const editButton = event.target.closest(".edit-product-btn");

    if (!editButton) return;

    const productID = editButton.dataset.id;

    // Find the selected product from existing product data
    const product = allProducts.find(
        item => item.Product_ID === productID
    );

    if (!product) {
        alert("Product not found.");
        return;
    }

    // Populate the form with existing product details
    document.getElementById("editProductID").value = product.Product_ID;
    document.getElementById("editProductName").value = product.Product_Name;
    document.getElementById("editProductCategory").value = product.Product_Category;
    document.getElementById("editProductDescription").value = product.Product_Description;
    document.getElementById("editProductPrice").value = product.Product_Price;
    document.getElementById("editProductStock").value = product.Stock_Quantity;

    editProductModal.style.display = "flex";
});

// Close Edit Modal
function closeEditProductModal() {
    editProductModal.style.display = "none";
    editProductForm.reset();
}

closeEditModal.addEventListener("click", closeEditProductModal);
cancelEditProduct.addEventListener("click", closeEditProductModal);

// Close when clicking outside the modal
editProductModal.addEventListener("click", (event) => {
    if (event.target === editProductModal) {
        closeEditProductModal();
    }
});

// =========================================
// UPDATE PRODUCT
// =========================================

editProductForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const productData = {
        Product_ID: document.getElementById("editProductID").value,
        Product_Name: document.getElementById("editProductName").value.trim(),
        Product_Category: document.getElementById("editProductCategory").value,
        Product_Description: document.getElementById("editProductDescription").value.trim(),
        Product_Price: document.getElementById("editProductPrice").value,
        Stock_Quantity: document.getElementById("editProductStock").value
    };

    try {
        const response = await fetch("../php/admin_update_product.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(productData)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Failed to update product.");
        }

        alert("Product updated successfully!");

        closeEditProductModal();

        // Reload products to display updated information
        await loadProducts();

    } catch (error) {
        console.error("Error updating product:", error);
        alert(error.message);
    }
});

// =========================================
// DELETE PRODUCT
// =========================================

productContainer.addEventListener("click", async (event) => {

    const deleteButton = event.target.closest(".delete-product-btn");

    if (!deleteButton) return;

    const productID = deleteButton.dataset.id;

    // Ask for confirmation
    const confirmDelete = confirm(
        `Are you sure you want to delete product ${productID}?`
    );

    if (!confirmDelete) return;

    try {
        const response = await fetch("../php/admin_delete_product.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                Product_ID: productID
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Failed to delete product.");
        }

        alert("Product deleted successfully!");

        // Reload products from the database
        await loadProducts();

    } catch (error) {
        console.error("Error deleting product:", error);
        alert(error.message);
    }
});