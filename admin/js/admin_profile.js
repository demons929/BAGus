async function loadAdminProfile(){
    try{
        const response = await fetch("../php/admin_profile.php");
        const data = await response.json();

        if(!data.success){
            console.error(data.message);
            return;
        }

        document.getElementById("adminName").textContent = "Hi, " + data.admin.Username;

        document.getElementById("adminID").textContent = data.admin.User_ID;
        
    }catch(error){
        console.error("Failed to load admin profile: ", error);
    }
}

loadAdminProfile();