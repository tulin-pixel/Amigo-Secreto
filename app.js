/*
 * ======================================================
 * AMIGO SECRETO
 * app.js
 * ======================================================
 *
 * Supabase:
 * - URL: URL de tu proyecto
 * - Key: Publishable Key
 *
 * NO uses una sb_secret_... en este archivo.
 * ======================================================
 */


/* ======================================================
   CONFIGURACIÓN DE SUPABASE
   ====================================================== */

const SUPABASE_URL =
  "https://bfpxtkwkrnrqxbenwdnx.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_fWZ_qIQvb4sxDtkj0XC0tw__4AIFfPs"


/*
 * Usamos window para evitar conflictos con una variable
 * llamada "db" que pueda existir en otro script.
 */
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

window.__AMIGO_SECRETO_SUPABASE_CLIENT__ = supabaseClient;


/* ======================================================
   VARIABLES
   ====================================================== */

let participanteActual = null;
let girando = false;

const RUTA_RULETA =
  window.location.pathname
    .toLowerCase()
    .endsWith("ruleta.html");


/* ======================================================
   UTILIDADES
   ====================================================== */

function mostrarMensaje(id, texto, error = false) {
  const elemento = document.getElementById(id);

  if (!elemento) return;

  elemento.textContent = texto;

  if (error) {
    elemento.style.color = "#ffb4b4";
  } else {
    elemento.style.color = "";
  }
}


function escaparHTML(texto) {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}


/* ======================================================
   PARTICIPANTE
   ====================================================== */

async function participar() {

  const nombre =
    document.getElementById("nombre")?.value.trim();

  /*
   * En tu index.html:
   * "codigo" = sección Adulto/Niño
   */
  const categoria =
    document.getElementById("codigo")?.value;

  /*
   * "clave" = código secreto del participante
   */
  const clave =
    document.getElementById("clave")?.value.trim();


  if (!nombre || !categoria || !clave) {

    mostrarMensaje(
      "mensaje",
      "Completa todos los campos.",
      true
    );

    return;
  }


  if (nombre.length < 2) {

    mostrarMensaje(
      "mensaje",
      "Ingresa tu nombre completo.",
      true
    );

    return;
  }


  if (clave.length < 6) {

    mostrarMensaje(
      "mensaje",
      "El código debe tener al menos 6 caracteres.",
      true
    );

    return;
  }


  mostrarMensaje(
    "mensaje",
    "Comprobando tus datos..."
  );


  try {

    const { data, error } =
      await supabaseClient.rpc(
        "validate_participant",
        {
          p_name: nombre,
          p_category: categoria,
          p_code: clave
        }
      );


    if (error) {
      throw error;
    }


    if (!data) {

      throw new Error(
        "Los datos del participante no son válidos."
      );

    }


    participanteActual = {
      nombre: nombre,
      categoria: categoria,
      clave: clave
    };


    sessionStorage.setItem(
      "participanteActual",
      JSON.stringify(participanteActual)
    );


    window.location.href = "ruleta.html";

  } catch (error) {

    console.error(
      "Error al validar participante:",
      error
    );


    mostrarMensaje(
      "mensaje",
      error.message ||
        "Nombre, sección o código incorrectos.",
      true
    );

  }

}


/* ======================================================
   RULETA
   ====================================================== */

function mostrarParticipante() {

  const elemento =
    document.getElementById(
      "nombreParticipante"
    );


  if (
    elemento &&
    participanteActual
  ) {

    elemento.textContent =
      participanteActual.nombre;

  }

}


async function girarRuleta() {

  if (girando) {
    return;
  }


  if (!participanteActual) {

    window.location.replace(
      "index.html"
    );

    return;
  }


  const ruleta =
    document.getElementById("ruleta");

  const boton =
    document.getElementById("girar");

  const resultado =
    document.getElementById("resultado");


  if (!ruleta || !resultado) {
    return;
  }


  girando = true;


  if (boton) {
    boton.disabled = true;
  }


  resultado.textContent =
    "¡La ruleta está girando! 🎁";


  ruleta.classList.remove("animar");


  /*
   * Forzamos un reflow para permitir
   * que la animación vuelva a ejecutarse.
   */
  void ruleta.offsetWidth;


  ruleta.classList.add("animar");


  try {

    const { data, error } =
      await supabaseClient.rpc(
        "reveal_result",
        {
          p_name:
            participanteActual.nombre,

          p_category:
            participanteActual.categoria,

          p_code:
            participanteActual.clave
        }
      );


    if (error) {
      throw error;
    }


    setTimeout(() => {

      resultado.textContent =
        `¡Tu amigo secreto es: ${data}! 🎉`;


      girando = false;


      /*
       * Eliminamos los datos de sesión
       * para impedir volver a revelar
       * el resultado desde esta sesión.
       */
      sessionStorage.removeItem(
        "participanteActual"
      );


      participanteActual = null;

    }, 3000);


  } catch (error) {

    console.error(
      "Error en la ruleta:",
      error
    );


    setTimeout(() => {

      resultado.textContent =
        error.message ||
        "No se pudo realizar el sorteo.";


      if (boton) {
        boton.disabled = false;
      }


      girando = false;


      ruleta.classList.remove(
        "animar"
      );

    }, 500);

  }

}


/* ======================================================
   ADMINISTRADOR
   ====================================================== */

async function loginAdmin() {

  const email =
    document
      .getElementById("emailAdmin")
      ?.value.trim();


  const password =
    document
      .getElementById("passwordAdmin")
      ?.value;


  if (!email || !password) {

    mostrarMensaje(
      "mensajeAdmin",
      "Ingresa correo y contraseña.",
      true
    );

    return;
  }


  mostrarMensaje(
    "mensajeAdmin",
    "Iniciando sesión..."
  );


  try {

    /*
     * Iniciar sesión con Supabase Auth.
     */
    const { error } =
      await supabaseClient.auth.signInWithPassword(
        {
          email: email,
          password: password
        }
      );


    if (error) {
      throw error;
    }


    /*
     * Comprobar que este usuario
     * realmente está registrado
     * como administrador.
     */
    const {
      data,
      error: adminError
    } = await supabaseClient.rpc(
      "admin_status"
    );


    if (adminError) {

      await supabaseClient.auth.signOut();

      throw adminError;

    }


    /*
     * Ocultar login.
     */
    document
      .getElementById("adminLogin")
      ?.classList.add("oculto");


    /*
     * Mostrar panel.
     */
    document
      .getElementById("adminPanel")
      ?.classList.remove("oculto");


    mostrarMensaje(
      "mensajeAdmin",
      "Sesión iniciada correctamente."
    );


    renderizarParticipantes(
      data || []
    );


  } catch (error) {

    console.error(
      "Error de administrador:",
      error
    );


    mostrarMensaje(
      "mensajeAdmin",
      error.message ||
        "No se pudo iniciar sesión.",
      true
    );

  }

}


/* ======================================================
   AGREGAR PARTICIPANTE
   ====================================================== */

async function agregarParticipante() {

  const nombre =
    document
      .getElementById("nuevoNombre")
      ?.value.trim();


  const categoria =
    document
      .getElementById("nuevaSeccion")
      ?.value;


  const codigo =
    document
      .getElementById("nuevoCodigo")
      ?.value.trim();


  if (!nombre || !categoria || !codigo) {

    mostrarMensaje(
      "mensajeAdmin",
      "Completa nombre, sección y código.",
      true
    );

    return;
  }


  if (codigo.length < 6) {

    mostrarMensaje(
      "mensajeAdmin",
      "El código del participante debe tener al menos 6 caracteres.",
      true
    );

    return;
  }


  mostrarMensaje(
    "mensajeAdmin",
    "Agregando participante..."
  );


  try {

    const { data, error } =
      await supabaseClient.rpc(
        "add_participant",
        {
          p_name: nombre,
          p_category: categoria,
          p_code: codigo
        }
      );


    if (error) {
      throw error;
    }


    mostrarMensaje(
      "mensajeAdmin",
      data ||
        "Participante agregado correctamente."
    );


    /*
     * Limpiar formulario.
     */
    const campoNombre =
      document.getElementById(
        "nuevoNombre"
      );

    const campoCodigo =
      document.getElementById(
        "nuevoCodigo"
      );


    if (campoNombre) {
      campoNombre.value = "";
    }


    if (campoCodigo) {
      campoCodigo.value = "";
    }


    /*
     * Actualizar lista.
     */
    await cargarParticipantes();


  } catch (error) {

    console.error(
      "Error al agregar participante:",
      error
    );


    mostrarMensaje(
      "mensajeAdmin",
      error.message ||
        "No se pudo agregar el participante.",
      true
    );

  }

}


/* ======================================================
   CARGAR PARTICIPANTES
   ====================================================== */

async function cargarParticipantes() {

  try {

    const {
      data,
      error
    } = await supabaseClient.rpc(
      "admin_status"
    );


    if (error) {
      throw error;
    }


    renderizarParticipantes(
      data || []
    );


  } catch (error) {

    console.error(
      "Error al cargar participantes:",
      error
    );


    mostrarMensaje(
      "mensajeAdmin",
      error.message ||
        "No se pudieron cargar los participantes.",
      true
    );

  }

}


/* ======================================================
   MOSTRAR PARTICIPANTES
   ====================================================== */

function renderizarParticipantes(
  participantes
) {

  const lista =
    document.getElementById(
      "listaParticipantes"
    );


  if (!lista) {
    return;
  }


  if (!participantes.length) {

    lista.innerHTML =
      '<div class="participante">' +
      'No hay participantes registrados.' +
      "</div>";

    return;
  }


  lista.innerHTML =
    participantes
      .map((p, index) => {

        return `
          <div class="participante">

            <strong>
              ${index + 1}.
              ${escaparHTML(
                p.participant_name
              )}
            </strong>

            <br>

            <small>
              ${escaparHTML(
                p.participant_category
              )}

              ·

              ${
                p.already_drawn
                  ? "Resultado revelado"
                  : "Pendiente"
              }
            </small>

          </div>
        `;

      })
      .join("");

}


/* ======================================================
   INICIAR SORTEO
   ====================================================== */

async function iniciarSorteo() {

  const confirmar =
    confirm(
      "¿Estás seguro de iniciar el sorteo?\n\n" +
      "Después de iniciarlo ya no podrás agregar nuevos participantes."
    );


  if (!confirmar) {
    return;
  }


  mostrarMensaje(
    "mensajeAdmin",
    "Preparando el sorteo..."
  );


  try {

    const {
      data,
      error
    } = await supabaseClient.rpc(
      "start_draw"
    );


    if (error) {
      throw error;
    }


    mostrarMensaje(
      "mensajeAdmin",
      data ||
        "Sorteo iniciado correctamente."
    );


    await cargarParticipantes();


  } catch (error) {

    console.error(
      "Error al iniciar sorteo:",
      error
    );


    mostrarMensaje(
      "mensajeAdmin",
      error.message ||
        "No se pudo iniciar el sorteo.",
      true
    );

  }

}


/* ======================================================
   CERRAR SESIÓN ADMIN
   ====================================================== */

async function cerrarAdmin() {

  try {

    await supabaseClient.auth.signOut();

  } catch (error) {

    console.error(
      "Error al cerrar sesión:",
      error
    );

  } finally {

    window.location.href =
      "admin.html";

  }

}


/* ======================================================
   INICIALIZACIÓN
   ====================================================== */

document.addEventListener(
  "DOMContentLoaded",
  async () => {

    /*
     * -----------------------------------------------
     * PÁGINA DE RULETA
     * -----------------------------------------------
     */

    if (RUTA_RULETA) {

      try {

        participanteActual =
          JSON.parse(
            sessionStorage.getItem(
              "participanteActual"
            )
          );

      } catch (error) {

        participanteActual =
          null;

      }


      if (!participanteActual) {

        window.location.replace(
          "index.html"
        );

        return;
      }


      mostrarParticipante();

      return;

    }


    /*
     * -----------------------------------------------
     * PÁGINA ADMIN
     * -----------------------------------------------
     */

    if (
      document.body.classList.contains(
        "pagina-admin"
      )
    ) {

      try {

        const {
          data: sessionData
        } =
          await supabaseClient.auth.getSession();


        /*
         * Si ya existe una sesión,
         * comprobar si es administrador.
         */
        if (
          sessionData?.session
        ) {

          const {
            data,
            error
          } =
            await supabaseClient.rpc(
              "admin_status"
            );


          if (!error) {

            document
              .getElementById(
                "adminLogin"
              )
              ?.classList.add(
                "oculto"
              );


            document
              .getElementById(
                "adminPanel"
              )
              ?.classList.remove(
                "oculto"
              );


            renderizarParticipantes(
              data || []
            );

          }

        }

      } catch (error) {

        console.error(
          "No se pudo comprobar la sesión:",
          error
        );

      }

    }

  }
);