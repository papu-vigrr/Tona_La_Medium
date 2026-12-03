
import { supabase } from "./supabase.js";

// ELEMENTOS DE LA PÁGINA
const seccionInventario = document.getElementById("seccion-inventario");
const seccionPedidos = document.getElementById("seccion-pedidos");
const seccionMensajes = document.getElementById("seccion-mensajes");

const listaInventario = document.getElementById("lista-inventario");
const listaPedidos = document.getElementById("lista-admin-pedidos");
const listaMensajes = document.getElementById("lista-admin-mensajes");

const mensaje = document.getElementById("mensaje-admin");

const botonInventario = document.getElementById("mostrar-inventario");
const botonPedidos = document.getElementById("mostrar-pedidos");
const botonMensajes = document.getElementById("mostrar-mensajes");
const botonCerrar = document.getElementById("cerrar-admin");

// COMPROBAR QUE EL USUARIO SEA ADMINISTRADOR
async function comprobarAdmin() {

    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
        window.location.href = "cuenta.html";
        return false;
    }

    const { data: perfil, error: errorPerfil } = await supabase
        .from("perfiles")
        .select("rol")
        .eq("id", user.id)
        .single();

    if (errorPerfil || !perfil || perfil.rol !== "admin") {
        alert("No tienes permiso para entrar al panel de administración.");
        window.location.href = "cuenta.html";
        return false;
    }

    return true;
}

// MOSTRAR UN APARTADO A LA VEZ
function mostrarSeccion(seccion) {

    seccionInventario.hidden = true;
    seccionPedidos.hidden = true;
    seccionMensajes.hidden = true;

    seccion.hidden = false;
    mensaje.textContent = "";
}

// BOTONES DEL MENÚ
botonInventario.addEventListener("click", () => {
    mostrarSeccion(seccionInventario);
    cargarInventario();
});

botonPedidos.addEventListener("click", () => {
    mostrarSeccion(seccionPedidos);
    cargarPedidos();
});

botonMensajes.addEventListener("click", () => {
    mostrarSeccion(seccionMensajes);
    cargarMensajes();
});

// CERRAR SESIÓN
botonCerrar.addEventListener("click", async () => {

    const { error } = await supabase.auth.signOut();

    if (error) {
        alert("No se pudo cerrar la sesión.");
        return;
    }

    window.location.href = "cuenta.html";
});

// FORMATO DE PRECIOS
function formatoPrecio(cantidad) {

    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN"
    }).format(cantidad);
}

// CARGAR INVENTARIO
async function cargarInventario() {

    listaInventario.innerHTML = "<p>Cargando productos...</p>";

    const { data: productos, error } = await supabase
        .from("productos")
        .select("id, nombre, categoria, precio, existencia, activo")
        .order("id");

    if (error) {
        console.error(error);
        listaInventario.textContent = "No se pudo cargar el inventario.";
        return;
    }

    listaInventario.innerHTML = "";

    productos.forEach((producto) => {

        const tarjeta = document.createElement("article");

        const nombre = document.createElement("h3");
        nombre.textContent = producto.nombre;

        const categoria = document.createElement("p");
        categoria.textContent = "Categoría: " + producto.categoria;

        const precio = document.createElement("p");
        precio.textContent = "Precio: " + formatoPrecio(producto.precio);

        const existencia = document.createElement("label");
        existencia.textContent = "Existencias:";

        const campo = document.createElement("input");
        campo.type = "number";
        campo.min = "0";
        campo.step = "1";
        campo.value = producto.existencia;
        campo.required = true;

        const botonGuardar = document.createElement("button");
        botonGuardar.type = "button";
        botonGuardar.textContent = "Guardar cambios";

        botonGuardar.addEventListener("click", async () => {

            const nuevaExistencia = Number(campo.value);

            if (
                campo.value.trim() === "" ||
                !Number.isInteger(nuevaExistencia) ||
                nuevaExistencia < 0
            ) {
                mensaje.textContent = "Escribe una cantidad válida.";
                return;
            }

            botonGuardar.disabled = true;
            mensaje.textContent = "Actualizando existencias...";

            const { error: errorActualizar } = await supabase
                .from("productos")
                .update({ existencia: nuevaExistencia })
                .eq("id", producto.id);

            botonGuardar.disabled = false;

            if (errorActualizar) {
                console.error(errorActualizar);
                mensaje.textContent = "No se pudieron actualizar las existencias.";
                return;
            }

            producto.existencia = nuevaExistencia;

            mensaje.textContent =
                "Existencias actualizadas para " + producto.nombre + ".";
        });

        tarjeta.appendChild(nombre);
        tarjeta.appendChild(categoria);
        tarjeta.appendChild(precio);
        tarjeta.appendChild(existencia);
        tarjeta.appendChild(campo);
        tarjeta.appendChild(botonGuardar);

        listaInventario.appendChild(tarjeta);
    });
}

// CARGAR PEDIDOS
async function cargarPedidos() {

    listaPedidos.innerHTML = "<p>Cargando pedidos...</p>";

    const { data: pedidos, error } = await supabase
        .from("pedidos")
        .select("*")
        .order("creado_en", { ascending: false });

    if (error) {
        console.error(error);
        listaPedidos.textContent = "No se pudieron cargar los pedidos.";
        return;
    }

    listaPedidos.innerHTML = "";

    if (!pedidos || pedidos.length === 0) {
        listaPedidos.textContent = "Todavía no hay pedidos registrados.";
        return;
    }

    for (const pedido of pedidos) {

        const tarjeta = document.createElement("article");
        tarjeta.className = "pedido-card";

        const titulo = document.createElement("h3");
        titulo.textContent = "Pedido #" + pedido.id;

        const fecha = document.createElement("p");
        fecha.textContent = "Fecha: " +
            new Date(pedido.creado_en).toLocaleString("es-MX");

        const cliente = document.createElement("p");
        cliente.textContent = "Cliente: " + pedido.nombre_recibe;

        const correo = document.createElement("p");
        correo.textContent = "Correo: " + pedido.correo;

        const telefono = document.createElement("p");
        telefono.textContent = "Teléfono: " + pedido.telefono;

        const direccion = document.createElement("p");
        direccion.textContent = "Dirección: " +
            pedido.direccion + ", " +
            pedido.ciudad + ", " +
            pedido.pais;

        const total = document.createElement("p");
        total.textContent = "Total: " + formatoPrecio(pedido.total);

        const estado = document.createElement("p");
        estado.textContent = "Estado: " + pedido.estado;

        const subtitulo = document.createElement("h4");
        subtitulo.textContent = "Productos del pedido:";

        const listaProductos = document.createElement("ul");

        const { data: detalles, error: errorDetalles } = await supabase
            .from("detalle_pedidos")
            .select("*")
            .eq("pedido_id", pedido.id);

        if (errorDetalles) {
            console.error(errorDetalles);
            listaProductos.textContent = "No se pudieron cargar los productos.";
        } else {

            detalles.forEach((producto) => {

                const elemento = document.createElement("li");

                elemento.textContent =
                    producto.nombre_producto +
                    " x" + producto.cantidad +
                    " - " + formatoPrecio(producto.subtotal);

                listaProductos.appendChild(elemento);
            });
        }

        tarjeta.appendChild(titulo);
        tarjeta.appendChild(fecha);
        tarjeta.appendChild(cliente);
        tarjeta.appendChild(correo);
        tarjeta.appendChild(telefono);
        tarjeta.appendChild(direccion);
        tarjeta.appendChild(total);
        tarjeta.appendChild(estado);
        tarjeta.appendChild(subtitulo);
        tarjeta.appendChild(listaProductos);

        listaPedidos.appendChild(tarjeta);
    }
}

// CARGAR MENSAJES DE CONTACTO
async function cargarMensajes() {

    listaMensajes.innerHTML = "<p>Cargando mensajes...</p>";

    const { data: mensajes, error } = await supabase
        .from("mensajes_contacto")
        .select("*")
        .order("creado_en", { ascending: false });

    if (error) {
        console.error("Error al cargar mensajes:", error);
        listaMensajes.textContent = "No se pudieron cargar los mensajes.";
        return;
    }

    listaMensajes.innerHTML = "";

    if (!mensajes || mensajes.length === 0) {
        listaMensajes.textContent = "Todavía no hay mensajes recibidos.";
        return;
    }

    mensajes.forEach((mensajeContacto) => {

        const tarjeta = document.createElement("article");
        tarjeta.className = "pedido-card";

        const nombre = document.createElement("h3");
        nombre.textContent = mensajeContacto.nombre;

        const correo = document.createElement("p");
        correo.textContent = "Correo: " + mensajeContacto.correo;

        const telefono = document.createElement("p");
        telefono.textContent = "Teléfono: " + mensajeContacto.telefono;

        const contenido = document.createElement("p");
        contenido.textContent = "Mensaje: " + mensajeContacto.mensaje;

        const fecha = document.createElement("p");
        fecha.textContent = "Fecha: " +
            new Date(mensajeContacto.creado_en).toLocaleString("es-MX");

        tarjeta.appendChild(nombre);
        tarjeta.appendChild(correo);
        tarjeta.appendChild(telefono);
        tarjeta.appendChild(contenido);
        tarjeta.appendChild(fecha);

        listaMensajes.appendChild(tarjeta);
    });
}

// INICIAR EL PANEL
async function iniciarPanel() {

    const esAdmin = await comprobarAdmin();

    if (!esAdmin) {
        return;
    }

    await cargarInventario();
}

iniciarPanel();
