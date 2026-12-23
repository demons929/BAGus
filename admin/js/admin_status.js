function applyStatusStyles(){
    const statusElements = document.querySelectorAll(".status-text");

    statusElements.forEach(element =>{
        const status = element.textContent.trim().toLowerCase();

        // Remove previous status classes
        element.classList.remove(
            "processing",
            "shipped",
            "delivered",
            "cancelled",
            "pending",
        );

        switch(status){
            case "processing":
                element.classList.add("processing");
                break;
            case "shipped":
                element.classList.add("shipped");
                break;
            case "delivered":
                element.classList.add("delivered");
                break;
            case "cancelled":
                element.classList.add("cancelled");
                break;
            case "pending":
                element.classList.add("pending");
                break;
        }
    });


}