
document.addEventListener("DOMContentLoaded", () => {

    // MENÚ HAMBURGUESA
    const botonMenu = document.getElementById("menu-toggle");
    const menu = document.getElementById("menu-principal");

    if (botonMenu && menu) {
        botonMenu.addEventListener("click", () => {
            menu.classList.toggle("activo");

            const abierto = menu.classList.contains("activo");

            botonMenu.setAttribute("aria-expanded", abierto);
            botonMenu.setAttribute(
                "aria-label",
                abierto ? "Cerrar menú" : "Abrir menú"
            );
        });
    }

    // ELEMENTOS DEL CARRITO
    const botonCarrito = document.getElementById("cart-toggle");
    const panelCarrito = document.getElementById("carrito-panel");
    const listaCarrito = document.getElementById("lista-carrito");
    const contadorCarrito = document.getElementById("contador-carrito");
    const totalCarrito = document.getElementById("total-carrito");
    const botonVaciar = document.getElementById("vaciar-carrito");
    const botonComprar = document.getElementById("comprar-carrito");

    // ELEMENTOS DEL FORMULARIO DE COMPRA
    const panelCompra = document.getElementById("checkout-panel");
    const formularioCompra = document.getElementById("formulario-compra");
    const botonCancelar = document.getElementById("cancelar-compra");
    const mensajeCompra = document.getElementById("mensaje-compra");

    // RECUPERAR EL CARRITO
    let carrito = [];

    try {
        carrito = JSON.parse(localStorage.getItem("carritoTona")) || [];
    } catch (error) {
        carrito = [];
    }

    // FORMATO DE PRECIOS
    function formatoPrecio(cantidad) {
        return new Intl.NumberFormat("es-MX", {
            style: "currency",
            currency: "MXN"
        }).format(cantidad);
    }

    // ACTUALIZAR EL CARRITO
    function actualizarCarrito() {

        if (!listaCarrito) {
            return;
        }

        listaCarrito.innerHTML = "";

        let total = 0;
        let cantidadTotal = 0;

        carrito.forEach((producto, indice) => {

            total += producto.precio * producto.cantidad;
            cantidadTotal += producto.cantidad;

            const elemento = document.createElement("li");

            const informacion = document.createElement("span");
            informacion.textContent =
                producto.nombre + " x" + producto.cantidad +
                " - " + formatoPrecio(producto.precio * producto.cantidad);

            const botonEliminar = document.createElement("button");
            botonEliminar.type = "button";
            botonEliminar.textContent = "Eliminar";
            botonEliminar.className = "eliminar-producto";
            botonEliminar.dataset.indice = indice;

            elemento.appendChild(informacion);
            elemento.appendChild(botonEliminar);

            listaCarrito.appendChild(elemento);
        });

        if (carrito.length === 0) {
            const mensaje = document.createElement("li");
            mensaje.textContent = "Tu carrito está vacío.";
            listaCarrito.appendChild(mensaje);
        }

        if (contadorCarrito) {
            contadorCarrito.textContent = cantidadTotal;
        }

        if (totalCarrito) {
            totalCarrito.textContent = formatoPrecio(total);
        }

        if (botonComprar) {
            botonComprar.disabled = carrito.length === 0;
        }

        if (botonVaciar) {
            botonVaciar.disabled = carrito.length === 0;
        }

        localStorage.setItem("carritoTona", JSON.stringify(carrito));
    }

    // AGREGAR PRODUCTOS AL CARRITO
    const botonesAgregar = document.querySelectorAll(".btn-carrito");

    botonesAgregar.forEach((boton) => {

        boton.addEventListener("click", () => {

            const producto = boton.closest("article");

            if (!producto) {
                return;
            }

            const nombre = producto.querySelector("h3").textContent.trim();

            // OBTENER EL ID DE SUPABASE
            const id = Number(producto.dataset.productoId);

            if (!id) {
                alert("No se pudo identificar este producto. Intenta nuevamente.");
                return;
            }

            const textoPrecio = Array.from(
                producto.querySelectorAll("p")
            ).find((parrafo) => parrafo.textContent.includes("Precio:"));

            if (!textoPrecio) {
                return;
            }

            const precio = Number(
                textoPrecio.textContent.replace(/[^\d]/g, "")
            );

            // BUSCAR SI EL PRODUCTO YA EXISTE
            const productoExistente = carrito.find(
                (elemento) =>
                    elemento.id === id ||
                    (!elemento.id && elemento.nombre.trim() === nombre)
            );

            if (productoExistente) {
                productoExistente.id = id;
                productoExistente.cantidad++;
            } else {
                carrito.push({
                    id: id,
                    nombre: nombre,
                    precio: precio,
                    cantidad: 1
                });
            }

            actualizarCarrito();
        });
    });

    // ABRIR Y CERRAR EL CARRITO
    if (botonCarrito && panelCarrito) {

        botonCarrito.addEventListener("click", () => {

            panelCarrito.hidden = !panelCarrito.hidden;

            botonCarrito.setAttribute(
                "aria-expanded",
                !panelCarrito.hidden
            );
        });
    }

    // ELIMINAR UN PRODUCTO
    if (listaCarrito) {

        listaCarrito.addEventListener("click", (evento) => {

            if (evento.target.classList.contains("eliminar-producto")) {

                const indice = Number(evento.target.dataset.indice);

                carrito.splice(indice, 1);

                actualizarCarrito();
            }
        });
    }

    // VACIAR EL CARRITO
    if (botonVaciar) {

        botonVaciar.addEventListener("click", () => {

            carrito = [];

            actualizarCarrito();
        });
    }

    // ABRIR EL FORMULARIO DE COMPRA
    if (botonComprar && panelCompra && panelCarrito) {

        botonComprar.addEventListener("click", () => {

            if (carrito.length === 0) {
                return;
            }

            panelCarrito.hidden = true;
            panelCompra.hidden = false;

            if (botonCarrito) {
                botonCarrito.setAttribute("aria-expanded", "false");
            }

            panelCompra.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });
    }

    // CANCELAR LA COMPRA
    if (botonCancelar && panelCompra) {

        botonCancelar.addEventListener("click", () => {

            panelCompra.hidden = true;

            if (mensajeCompra) {
                mensajeCompra.textContent = "";
            }
        });
    }

    // FINALIZAR LA COMPRA Y GUARDAR EN SUPABASE
    if (formularioCompra) {

        formularioCompra.addEventListener("submit", async (evento) => {

            evento.preventDefault();

            if (!formularioCompra.reportValidity()) {
                return;
            }

            if (carrito.length === 0) {
                return;
            }

            if (mensajeCompra) {
                mensajeCompra.textContent = "Procesando tu compra...";
            }

            try {

                // CONECTAR CON SUPABASE
                const { supabase } = await import("./supabase.js");

                // COMPROBAR SI EL CLIENTE INICIÓ SESIÓN
                const { data: { user }, error: errorUsuario } =
                    await supabase.auth.getUser();

                if (errorUsuario) {
                    throw errorUsuario;
                }

                if (!user) {
                    if (mensajeCompra) {
                        mensajeCompra.textContent =
                            "Para comprar necesitas iniciar sesión o crear una cuenta.";
                    }

                    return;
                }

                // OBTENER LOS DATOS DEL FORMULARIO
                const nombre = document.getElementById("nombre-recibe").value.trim();
                const correo = document.getElementById("correo-compra").value.trim();
                const telefono = document.getElementById("telefono-compra").value.trim();
                const direccion = document.getElementById("direccion-compra").value.trim();
                const ciudad = document.getElementById("ciudad-compra").value.trim();
                const pais = document.getElementById("pais-compra").value.trim();

                // PREPARAR LOS PRODUCTOS DEL CARRITO
                const productosCompra = carrito.map((producto) => ({
                    id: producto.id,
                    cantidad: producto.cantidad
                }));

                // REGISTRAR EL PEDIDO EN SUPABASE
                const { data, error } = await supabase.rpc("registrar_compra", {
                    p_nombre_recibe: nombre,
                    p_correo: correo,
                    p_telefono: telefono,
                    p_direccion: direccion,
                    p_ciudad: ciudad,
                    p_pais: pais,
                    p_productos: productosCompra
                });

                if (error) {
                    throw error;
                }

                // CONSULTAR LA REFERENCIA SIMULADA DE OXXO
                const { data: pedidoPago, error: errorPago } = await supabase
                    .from("pedidos")
                    .select("referencia_pago, estado_pago, forma_pago, total")
                    .eq("id", data)
                    .single();

                // MOSTRAR LAS INSTRUCCIONES DE PAGO
                if (mensajeCompra) {

                    if (errorPago || !pedidoPago) {

                        mensajeCompra.textContent =
                            "¡Tu pedido #" + data +
                            " fue registrado correctamente! " +
                            "No se pudo consultar la referencia de pago. " +
                            "Puedes revisar tu pedido en Mis pedidos.";

                    } else {

                        mensajeCompra.textContent =
                            "¡Gracias por tu compra! Tu pedido #" + data +
                            " fue registrado correctamente. " +
                            "Método de pago: " + pedidoPago.forma_pago + ". " +
                            "Total: " + formatoPrecio(pedidoPago.total) + ". " 
                             + pedidoPago.referencia_pago + ". " +
                            "Estado del pago: " + pedidoPago.estado_pago + ". ";
                    }
                }

                // VACIAR EL CARRITO SOLO SI LA COMPRA FUE EXITOSA
                carrito = [];
                actualizarCarrito();

                formularioCompra.reset();

                // MANTENER VISIBLE EL MENSAJE DE CONFIRMACIÓN
                // El cliente puede cerrar el formulario cuando termine de leerlo.

            } catch (error) {

                console.error("Error al registrar la compra:", error);

                if (mensajeCompra) {
                    mensajeCompra.textContent =
                        error.message ||
                        "No se pudo registrar tu compra. Inténtalo nuevamente.";
                }
            }
        });
    }

    // FORMULARIO DE CONTACTO Y CONEXIÓN CON SUPABASE
    const formularioContacto = document.getElementById("formulario-contacto");
    const mensajeFormulario = document.getElementById("mensaje-formulario");

    if (formularioContacto) {

        const nombreContacto = document.getElementById("nombre");
        const correo = document.getElementById("correo");
        const telefono = document.getElementById("telefono");
        const mensajeContacto = document.getElementById("mensaje");

        // QUITAR ERRORES AL ESCRIBIR
        if (correo) {
            correo.addEventListener("input", () => {
                correo.setCustomValidity("");
            });
        }

        if (telefono) {
            telefono.addEventListener("input", () => {
                telefono.setCustomValidity("");
            });
        }

        // VALIDAR Y ENVIAR EL MENSAJE
        formularioContacto.addEventListener("submit", async (evento) => {

            evento.preventDefault();

            if (mensajeFormulario) {
                mensajeFormulario.textContent = "";
            }

            // COMPROBAR LOS CAMPOS OBLIGATORIOS
            if (!formularioContacto.reportValidity()) {
                return;
            }

            // VALIDAR CORREO
            const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                correo.value.trim()
            );

            if (!correoValido) {
                correo.setCustomValidity(
                    "Escribe un correo válido, por ejemplo: ejemplo@gmail.com"
                );

                correo.reportValidity();
                return;
            }

            // VALIDAR TELÉFONO
            const telefonoValido = /^[0-9]{10}$/.test(
                telefono.value.trim()
            );

            if (!telefonoValido) {
                telefono.setCustomValidity(
                    "El teléfono debe contener exactamente 10 números."
                );

                telefono.reportValidity();
                return;
            }

            try {

                if (mensajeFormulario) {
                    mensajeFormulario.textContent = "Enviando tu mensaje...";
                }

                // CONECTAR CON SUPABASE
                const { supabase } = await import("./supabase.js");

                // GUARDAR EL MENSAJE EN LA TABLA
                const { error } = await supabase
                    .from("mensajes_contacto")
                    .insert([{
                        nombre: nombreContacto.value.trim(),
                        correo: correo.value.trim(),
                        telefono: telefono.value.trim(),
                        mensaje: mensajeContacto.value.trim()
                    }]);

                if (error) {
                    throw error;
                }

                // CONFIRMAR EL ENVÍO
                if (mensajeFormulario) {
                    mensajeFormulario.textContent =
                        "¡Gracias por contactarnos! Tu mensaje fue enviado correctamente.";
                }

                formularioContacto.reset();

            } catch (error) {

                console.error("Error al enviar el mensaje:", error);

                if (mensajeFormulario) {
                    mensajeFormulario.textContent =
                        "No se pudo enviar tu mensaje. Inténtalo nuevamente.";
                }
            }
        });

        // LIMPIAR EL MENSAJE AL REINICIAR EL FORMULARIO
        formularioContacto.addEventListener("reset", () => {

            if (mensajeFormulario) {
                mensajeFormulario.textContent = "";
            }
        });
    }

    // ACTUALIZAR EL CARRITO AL ABRIR LA PÁGINA
    actualizarCarrito();

});
