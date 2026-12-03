import { supabase } from "./supabase.js";

// ELEMENTOS DE LA PÁGINA
const formularioLogin = document.getElementById("formulario-login");
const formularioRegistro = document.getElementById("formulario-registro");

const botonLogin = document.getElementById("mostrar-login");
const botonRegistro = document.getElementById("mostrar-registro");

const mensaje = document.getElementById("mensaje-cuenta");

// TRADUCIR MENSAJES DE ERROR
function traducirError(error) {
    const texto = error.message.toLowerCase();

    if (texto.includes("invalid login credentials")) {
        return "El correo o la contraseña son incorrectos. Verifica tus datos.";
    }

    if (texto.includes("user already registered")) {
        return "Este correo ya tiene una cuenta registrada.";
    }

    if (texto.includes("password should be at least")) {
        return "La contraseña debe tener al menos 6 caracteres.";
    }

    if (texto.includes("unable to validate email")) {
        return "El correo electrónico no es válido.";
    }

    if (texto.includes("email not confirmed")) {
        return "Debes confirmar tu correo antes de iniciar sesión.";
    }

    return "Ocurrió un error. Verifica tus datos e intenta nuevamente.";
}

// CERRAR SESIÓN
const botonCerrarSesion = document.getElementById("cerrarsesion");

if (botonCerrarSesion) {
    botonCerrarSesion.addEventListener("click", async () => {

        const { error } = await supabase.auth.signOut();

        if (error) {
            alert("No se pudo cerrar la sesión.");
            return;
        }

        alert("Sesión cerrada correctamente.");
        window.location.href = "index.html";
    });
}

// CAMBIAR ENTRE FORMULARIOS
botonLogin.addEventListener("click", () => {
    formularioLogin.hidden = false;
    formularioRegistro.hidden = true;
    mensaje.textContent = "";
});

botonRegistro.addEventListener("click", () => {
    formularioLogin.hidden = true;
    formularioRegistro.hidden = false;
    mensaje.textContent = "";
});

// REGISTRAR UNA CUENTA
formularioRegistro.addEventListener("submit", async (evento) => {

    evento.preventDefault();
    mensaje.textContent = "Creando tu cuenta...";

    const nombre = document.getElementById("nombre-registro").value.trim();
    const correo = document.getElementById("correo-registro").value.trim();
    const contrasena = document.getElementById("contrasena-registro").value;
    const confirmar = document.getElementById("confirmar-contrasena").value;

    if (contrasena !== confirmar) {
        mensaje.textContent = "Las contraseñas no coinciden.";
        return;
    }

    try {

        const { data, error } = await supabase.auth.signUp({
            email: correo,
            password: contrasena,
            options: {
                data: {
                    nombre_completo: nombre
                }
            }
        });

        if (error) {
            throw error;
        }

        if (data.session) {
            mensaje.textContent = "¡Tu cuenta fue creada! Ya puedes comprar.";

            setTimeout(() => {
                window.location.href = "productos.html";
            }, 1500);

        } else {
            mensaje.textContent =
                "Tu registro fue recibido. Revisa tu correo para confirmar la cuenta y después inicia sesión.";
        }

        formularioRegistro.reset();

    } catch (error) {
        console.error("Error al registrarse:", error);
        mensaje.textContent = traducirError(error);
    }
});

// INICIAR SESIÓN
formularioLogin.addEventListener("submit", async (evento) => {

    evento.preventDefault();
    mensaje.textContent = "Iniciando sesión...";

    const correo = document.getElementById("correo-login").value.trim();
    const contrasena = document.getElementById("contrasena-login").value;

    try {

        const { data, error } = await supabase.auth.signInWithPassword({
            email: correo,
            password: contrasena
        });

        if (error) {
            throw error;
        }

        // CONSULTAR EL ROL DEL USUARIO
        const { data: perfil, error: errorPerfil } = await supabase
            .from("perfiles")
            .select("rol")
            .eq("id", data.user.id)
            .single();

        if (errorPerfil || !perfil) {
            console.error("Error al consultar el perfil:", errorPerfil);
            mensaje.textContent = "No se pudo comprobar el tipo de cuenta.";
            return;
        }

        mensaje.textContent = "¡Bienvenido! Has iniciado sesión correctamente.";

        // ENVIAR AL USUARIO SEGÚN SU ROL
        setTimeout(() => {

            if (perfil.rol === "admin") {
                window.location.href = "admin.html";
            } else {
                window.location.href = "productos.html";
            }

        }, 1000);

    } catch (error) {
        console.error("Error al iniciar sesión:", error);
        mensaje.textContent = traducirError(error);
    }
});
