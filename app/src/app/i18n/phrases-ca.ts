import { OPENING_HOURS_TEXT } from '../services/opening-hours';

/** Texto en castellano → texto en catalán. */
export type PhraseBook = Readonly<Record<string, string>>;

/**
 * Traducciones al catalán de los textos comunes de la tienda, junto a su original en castellano.
 * Los huecos entre llaves (`{name}`) se rellenan al mostrar el texto y deben conservarse.
 */
export const PHRASES_CA: PhraseBook = {
  // Títulos de las páginas (pestaña del navegador)
  'Cal Sardà | Productos de siempre desde 1930': 'Cal Sardà | Productes de sempre des de 1930',
  'Historia de Cal Sardà | Cal Sardà': 'Història de Cal Sardà | Cal Sardà',
  'Tienda online | Cal Sardà': 'Botiga online | Cal Sardà',
  'Preparar pedido | Cal Sardà': 'Preparar la comanda | Cal Sardà',
  'Iniciar sesión | Cal Sardà': 'Iniciar sessió | Cal Sardà',
  'Crear cuenta | Cal Sardà': 'Crear un compte | Cal Sardà',
  'Galería | Cal Sardà': 'Galeria | Cal Sardà',
  'Contacto | Cal Sardà': 'Contacte | Cal Sardà',
  'Boletín | Cal Sardà': 'Butlletí | Cal Sardà',
  'Descubre el territorio | Cal Sardà': 'Descobreix el territori | Cal Sardà',
  'Lotes para empresas | Cal Sardà': 'Lots per a empreses | Cal Sardà',
  'Lotes y cestas gourmet | Cal Sardà': 'Lots i cistelles gurmet | Cal Sardà',
  'Configurador de lotes gourmet a medida | Cal Sardà':
    'Configurador de lots gurmet a mida | Cal Sardà',
  'Tarjeta regalo digital | Cal Sardà': 'Targeta regal digital | Cal Sardà',
  'Preguntas frecuentes | Cal Sardà': 'Preguntes freqüents | Cal Sardà',
  'Blog gastronómico y recetas | Cal Sardà': 'Blog gastronòmic i receptes | Cal Sardà',
  'Aviso legal | Cal Sardà': 'Avís legal | Cal Sardà',
  'Política de privacidad | Cal Sardà': 'Política de privacitat | Cal Sardà',
  'Política de cookies | Cal Sardà': 'Política de cookies | Cal Sardà',
  'Condiciones generales | Cal Sardà': 'Condicions generals | Cal Sardà',
  'Mapa web | Cal Sardà': 'Mapa del web | Cal Sardà',
  'Producto no encontrado | Cal Sardà': 'Producte no trobat | Cal Sardà',
  'Artículo no encontrado | Blog Cal Sardà': 'Article no trobat | Blog Cal Sardà',

  // Cabecera, menú y buscador
  'Navegación principal': 'Navegació principal',
  'Contacto y redes sociales': 'Contacte i xarxes socials',
  'Llamar al 93 232 55 08': 'Trucar al 93 232 55 08',
  Teléfono: 'Telèfon',
  'Contactar por WhatsApp': 'Contactar per WhatsApp',
  'Ver Cal Sardà en Google Maps': 'Veure Cal Sardà a Google Maps',
  'Cal Sardà en Facebook': 'Cal Sardà a Facebook',
  'Cal Sardà en Instagram': 'Cal Sardà a Instagram',
  'Cal Sardà, inicio': 'Cal Sardà, inici',
  'DESDE 1930': 'DES DE 1930',
  'CAL SARDÀ · DESDE 1930': 'CAL SARDÀ · DES DE 1930',
  'Descubre nuestra tienda': 'Descobreix la nostra botiga',
  'Interior de Cal Sardà con mostrador y estanterías de productos':
    'Interior de Cal Sardà amb el taulell i prestatgeries de productes',
  'Borrar búsqueda': 'Esborrar la cerca',
  Buscar: 'Cercar',
  'Resultados de búsqueda': 'Resultats de la cerca',
  Productos: 'Productes',
  'Productos encontrados': 'Productes trobats',
  'Buscando…': 'Cercant…',
  '{count} resultado': '{count} resultat',
  '{count} resultados': '{count} resultats',
  'Calle Marina, 237': 'Carrer de la Marina, 237',

  // Cesta
  '{count} artículos': '{count} articles',
  '{count} producto': '{count} producte',
  '{count} productos': '{count} productes',
  'Restar una unidad de {name}': 'Treure una unitat de {name}',
  'Añadir una unidad de {name}': 'Afegir una unitat de {name}',
  'Eliminar {name} de la cesta': 'Eliminar {name} de la cistella',
  'Añadir {name} a la cesta': 'Afegir {name} a la cistella',
  'Añadir {count} unidad de {name} a la cesta': 'Afegir {count} unitat de {name} a la cistella',
  'Añadir {count} unidades de {name} a la cesta': 'Afegir {count} unitats de {name} a la cistella',
  'Recomendaciones del colmado': 'Recomanacions del colmado',
  'Añadir recomendación': 'Afegir la recomanació',
  '{name}: una unidad añadida. Total: {total}.': '{name}: una unitat afegida. Total: {total}.',
  '{name}: una unidad restada. Total: {total}.': '{name}: una unitat treta. Total: {total}.',
  '{name} eliminado de la cesta.': '{name} eliminat de la cistella.',
  'Recuperación de cesta pendiente': 'Recuperació de la cistella pendent',
  'Retomar compra de la cesta pendiente': 'Reprendre la compra de la cistella pendent',
  'Descartar aviso': 'Descartar l’avís',

  // Portada
  'Una de las generaciones de Cal Sardà en el interior de la tienda':
    'Una de les generacions de Cal Sardà a l’interior de la botiga',
  'Momentos de la historia de Cal Sardà': 'Moments de la història de Cal Sardà',
  Hoy: 'Avui',
  'Ver ficha de {name}': 'Veure la fitxa de {name}',
  'Producto seleccionado': 'Producte seleccionat',
  Selección: 'Selecció',
  'Descubre {name}': 'Descobreix {name}',
  'Café de siempre': 'Cafè de sempre',
  'Café Sardà': 'Cafè Sardà',
  'Café Sardà seleccionado en la tienda': 'Cafè Sardà seleccionat a la botiga',
  'Para abrir el apetito': 'Per obrir la gana',
  'Conservas del mar': 'Conserves del mar',
  'Conservas gourmet del mar': 'Conserves gurmet del mar',
  'A granel': 'A granel',
  'Frutos secos': 'Fruits secs',
  'Selección de frutos secos a granel': 'Selecció de fruits secs a granel',
  'Para compartir': 'Per compartir',
  'Dulces y turrones': 'Dolços i torrons',
  'Dulces tradicionales y turrones': 'Dolços tradicionals i torrons',
  'Descubre los lotes gourmet de Cal Sardà': 'Descobreix els lots gurmet de Cal Sardà',
  'Lote gourmet preparado con dulces y productos selectos':
    'Lot gurmet preparat amb dolços i productes selectes',

  // Tienda y ficha de producto
  'Filtrar productos por categoría': 'Filtrar els productes per categoria',
  'Filtrar por alérgenos y dietas': 'Filtrar per al·lèrgens i dietes',
  'Información dietética': 'Informació dietètica',
  'Información sobre alérgenos y dietas': 'Informació sobre al·lèrgens i dietes',
  '{name} · foto {index}': '{name} · foto {index}',
  '{name} · miniatura {index}': '{name} · miniatura {index}',
  'Fotos de {name}': 'Fotos de {name}',
  'Ver foto {index} de {total}': 'Veure la foto {index} de {total}',
  Gluten: 'Gluten',
  Lactosa: 'Lactosa',
  Huevo: 'Ou',
  Soja: 'Soja',
  Sulfitos: 'Sulfits',
  'Pescado / Marisco': 'Peix / Marisc',
  Sésamo: 'Sèsam',

  // Aviso de reposición
  'Gracias por confiar en nuestro colmado artesano.':
    'Gràcies per confiar en el nostre colmado artesà.',
  'No te preocupes, recibirás el aviso automáticamente en cuanto vuelva a haber existencias.':
    'No et preocupis, rebràs l’avís automàticament tan bon punt torni a haver-hi estoc.',

  // Cookies
  'Consentimiento de cookies': 'Consentiment de cookies',
  'CAL SARDÀ · PRIVACIDAD': 'CAL SARDÀ · PRIVACITAT',
  'CAL SARDÀ · CONFIGURACIÓN': 'CAL SARDÀ · CONFIGURACIÓ',

  // Lotes a medida y tarjeta regalo
  'Migas de pan': 'Fil d’Ariadna',
  'Pasos de configuración': 'Passos de la configuració',
  'Filtrar por sección': 'Filtrar per secció',
  'Resumen flotante del lote a medida': 'Resum flotant del lot a mida',
  'Opciones de tarjeta regalo': 'Opcions de la targeta regal',
  'destinatario@email.com': 'destinatari@email.com',
  'tu-correo@email.com': 'el-teu-correu@email.com',
  'Por favor, completa los campos obligatorios (*).':
    'Si us plau, completa els camps obligatoris (*).',
  'Introduce un código de tarjeta regalo.': 'Introdueix un codi de targeta regal.',
  'Tarjeta regalo no encontrada o inexistente.': 'Targeta regal no trobada o inexistent.',
  'Esta tarjeta regalo no está activa.': 'Aquesta targeta regal no està activa.',
  'Esta tarjeta regalo no tiene saldo restante.': 'Aquesta targeta regal no té saldo restant.',
  'Tarjeta regalo no válida o sin saldo restante.': 'Targeta regal no vàlida o sense saldo.',
  'No se ha podido comprobar la tarjeta regalo. Inténtalo de nuevo.':
    'No s’ha pogut comprovar la targeta regal. Torna-ho a provar.',
  'No se ha podido emitir la tarjeta regalo. Inténtalo de nuevo.':
    'No s’ha pogut emetre la targeta regal. Torna-ho a provar.',
  'No hemos podido canjear la tarjeta regalo y la hemos quitado del pedido. Revisa el nuevo total antes de confirmar.':
    'No hem pogut bescanviar la targeta regal i l’hem tret de la comanda. Revisa el nou total abans de confirmar.',

  // Contacto
  'tu@correo.com': 'el-teu@correu.com',

  // Preparar pedido
  'CAL SARDÀ · COMPRA': 'CAL SARDÀ · COMPRA',
  'Franjas horarias disponibles': 'Franges horàries disponibles',
  'Transacción completada:': 'Transacció completada:',
  'El importe de': 'L’import de',
  'ha sido procesado correctamente mediante pasarela segura.':
    's’ha processat correctament mitjançant una passarel·la segura.',
  'Para:': 'Per a:',
  'De:': 'De:',
  'Aplicar cupón de descuento': 'Aplicar un cupó de descompte',
  'Código promocional': 'Codi promocional',
  'de descuento': 'de descompte',
  'Eliminar cupón': 'Eliminar el cupó',
  'Canjear tarjeta regalo': 'Bescanviar una targeta regal',
  'Código de tarjeta regalo': 'Codi de la targeta regal',
  'Saldo restante tras canje:': 'Saldo restant després del bescanvi:',
  'Eliminar tarjeta regalo': 'Eliminar la targeta regal',
  'Pago en tienda física en el momento de la recogida (tarjeta bancaria o efectivo) o mediante Bizum.':
    'Pagament a la botiga física en el moment de la recollida (targeta bancària o efectiu) o mitjançant Bizum.',
  'Pago por Bizum al confirmar el encargo telefónicamente o contra reembolso al recibirlo.':
    'Pagament per Bizum en confirmar l’encàrrec per telèfon o contra reemborsament en rebre’l.',
  'Tarjeta bancaria (Visa / Mastercard)': 'Targeta bancària (Visa / Mastercard)',
  'Bizum (Pago móvil instantáneo)': 'Bizum (pagament mòbil instantani)',
  'Pago en tienda física / Al recibir': 'Pagament a la botiga / En rebre',
  [`Disponible para recogida en tienda (Carrer de Marina, 237, Barcelona) a partir del próximo día laborable. ${OPENING_HOURS_TEXT.es}`]: `Disponible per recollir a la botiga (Carrer de la Marina, 237, Barcelona) a partir del proper dia laborable. ${OPENING_HOURS_TEXT.ca}`,
  'Entrega estimada en 24-48 horas laborables (transporte refrigerado urgente)':
    'Lliurament estimat en 24-48 hores laborables (transport refrigerat urgent)',

  // Avisos del formulario de pedido
  'El nombre y apellidos son obligatorios.': 'El nom i els cognoms són obligatoris.',
  'Introduce un nombre válido.': 'Introdueix un nom vàlid.',
  'El correo electrónico es obligatorio.': 'El correu electrònic és obligatori.',
  'Introduce un correo electrónico válido (ej. usuario@dominio.com).':
    'Introdueix un correu electrònic vàlid (ex. usuari@domini.com).',
  'El teléfono de contacto es obligatorio.': 'El telèfon de contacte és obligatori.',
  'Introduce un teléfono español válido de 9 dígitos (ej. 612 34 56 78 o 93 232 55 08).':
    'Introdueix un telèfon espanyol vàlid de 9 dígits (ex. 612 34 56 78 o 93 232 55 08).',
  'La dirección de entrega es obligatoria.': 'L’adreça de lliurament és obligatòria.',
  'Introduce una dirección completa.': 'Introdueix una adreça completa.',
  'El código postal es obligatorio.': 'El codi postal és obligatori.',
  'Introduce un código postal válido de 5 dígitos (01000 - 52999).':
    'Introdueix un codi postal vàlid de 5 dígits (01000 - 52999).',
  'La población o ciudad es obligatoria.': 'La població o ciutat és obligatòria.',
  'Introduce una población válida.': 'Introdueix una població vàlida.',
  'El número de tarjeta es obligatorio.': 'El número de targeta és obligatori.',
  'La fecha de caducidad es obligatoria.': 'La data de caducitat és obligatòria.',
  'El CVC es obligatorio.': 'El CVC és obligatori.',
  'El teléfono para Bizum es obligatorio.': 'El telèfon per a Bizum és obligatori.',

  // Pago y cupones
  'El número de teléfono para Bizum no es válido (debe tener al menos 9 dígitos).':
    'El número de telèfon per a Bizum no és vàlid (ha de tenir almenys 9 dígits).',
  'El teléfono para Bizum debe ser un móvil español válido de 9 dígitos (iniciado por 6 o 7).':
    'El telèfon per a Bizum ha de ser un mòbil espanyol vàlid de 9 dígits (que comenci per 6 o 7).',
  'Tarjeta rechazada por la entidad emisora (fondos insuficientes o límite excedido).':
    'Targeta rebutjada per l’entitat emissora (fons insuficients o límit excedit).',
  'El número de tarjeta no es válido. Comprueba los dígitos introducidos.':
    'El número de targeta no és vàlid. Comprova els dígits introduïts.',
  'El número de tarjeta debe contener entre 13 y 19 dígitos numéricos.':
    'El número de targeta ha de tenir entre 13 i 19 dígits numèrics.',
  'El número de tarjeta no supera el algoritmo de verificación.':
    'El número de targeta no supera l’algorisme de verificació.',
  'La fecha de caducidad debe tener formato MM/AA (ej: 08/28).':
    'La data de caducitat ha de tenir el format MM/AA (ex.: 08/28).',
  'La tarjeta está caducada.': 'La targeta està caducada.',
  'El código de seguridad (CVC) debe tener 3 o 4 dígitos.':
    'El codi de seguretat (CVC) ha de tenir 3 o 4 dígits.',
  'Error en la comunicación con Stripe': 'Error en la comunicació amb Stripe',
  'No se ha podido procesar el pago. Por favor, revisa tus datos.':
    'No s’ha pogut processar el pagament. Si us plau, revisa les teves dades.',
  'Introduce un código de cupón.': 'Introdueix un codi de cupó.',
  'El cupón introducido no es válido o no existe.': 'El cupó introduït no és vàlid o no existeix.',
  'Este cupón se encuentra inactivo actualmente.': 'Aquest cupó no està actiu actualment.',
  'Este cupón promocional ha caducado.': 'Aquest cupó promocional ha caducat.',
  'Este cupón requiere una compra mínima de {minimum} € (subtotal actual: {subtotal} €).':
    'Aquest cupó requereix una compra mínima de {minimum} € (subtotal actual: {subtotal} €).',

  // Cuenta: acceso y registro
  'Área de usuario o formulario de inicio de sesión': 'Àrea d’usuari o formulari d’inici de sessió',
  'Formulario para crear una cuenta': 'Formulari per crear un compte',
  'nombre@ejemplo.com': 'nom@exemple.com',
  'Calle, número, piso': 'Carrer, número, pis',
  'Las credenciales introducidas son incorrectas.': 'Les credencials introduïdes són incorrectes.',
  'Ya existe una cuenta registrada con este correo electrónico.':
    'Ja hi ha un compte registrat amb aquest correu electrònic.',
  'La contraseña debe tener un mínimo de 8 caracteres.':
    'La contrasenya ha de tenir un mínim de 8 caràcters.',
  'No se ha encontrado ninguna cuenta con ese correo electrónico.':
    'No s’ha trobat cap compte amb aquest correu electrònic.',
  'No hay ninguna sesión activa.': 'No hi ha cap sessió activa.',
  'No hay ninguna sesión activa o direcciones.': 'No hi ha cap sessió activa o adreces.',
  'No hay usuario autenticado.': 'No hi ha cap usuari autenticat.',
  'Usuario no encontrado.': 'Usuari no trobat.',
  'Usuario no disponible.': 'Usuari no disponible.',
  'No se pudo crear el usuario.': 'No s’ha pogut crear l’usuari.',
  'La contraseña actual no es correcta.': 'La contrasenya actual no és correcta.',
  'La nueva contraseña debe tener un mínimo de 8 caracteres.':
    'La nova contrasenya ha de tenir un mínim de 8 caràcters.',
  'Error al iniciar sesión.': 'Error en iniciar la sessió.',
  'Error inesperado de autenticación': 'Error inesperat d’autenticació',
  'Error al crear la cuenta.': 'Error en crear el compte.',
  'Error al registrar la cuenta.': 'Error en registrar el compte.',
  'Error al registrar la cuenta': 'Error en registrar el compte',
  'Error al solicitar recuperación': 'Error en sol·licitar la recuperació',
  'No se ha podido enviar el correo de recuperación.':
    'No s’ha pogut enviar el correu de recuperació.',
  'Error al actualizar perfil': 'Error en actualitzar el perfil',
  'Error al actualizar el perfil.': 'Error en actualitzar el perfil.',
  'Error al cambiar la contraseña.': 'Error en canviar la contrasenya.',
  'Error al guardar la dirección.': 'Error en desar l’adreça.',
  'Error al guardar los datos fiscales.': 'Error en desar les dades fiscals.',
  'Error al guardar preferencias.': 'Error en desar les preferències.',
  'Error inesperado al guardar preferencias.': 'Error inesperat en desar les preferències.',

  // Cuenta: pedidos
  'Pestañas de la cuenta': 'Pestanyes del compte',
  'Cargando tus pedidos...': 'Carregant les teves comandes...',
  'Visitar la tienda online →': 'Visitar la botiga online →',
  REFERENCIA: 'REFERÈNCIA',
  Domicilio: 'Domicili',
  Recogida: 'Recollida',
  'Proforma pendiente de pago': 'Proforma pendent de pagament',
  Presupuesto: 'Pressupost',
  'Cita concertada:': 'Cita concertada:',
  'Progreso del encargo': 'Progrés de l’encàrrec',
  'Copiar código PIN para el mostrador': 'Copiar el codi PIN per al taulell',
  '08013 Barcelona (Sagrada Familia)': '08013 Barcelona (Sagrada Família)',
  '{count} producto incluido': '{count} producte inclòs',
  '{count} productos incluidos': '{count} productes inclosos',
  'Ocultar detalle ▲': 'Amagar el detall ▲',
  'Ver productos ▼': 'Veure els productes ▼',
  Producto: 'Producte',
  'Cant.': 'Quant.',
  'En tus favoritos': 'Als teus preferits',
  'Añadir a tus favoritos': 'Afegir als teus preferits',
  'Notas:': 'Notes:',
  'Total del encargo:': 'Total de l’encàrrec:',
  'Añadir los productos de este pedido a la cesta':
    'Afegir els productes d’aquesta comanda a la cistella',
  'Descargar factura simplificada en PDF': 'Descarregar la factura simplificada en PDF',

  // Cuenta: direcciones y favoritos
  España: 'Espanya',
  Casa: 'Casa',
  'Establecer como dirección predeterminada': 'Establir com a adreça predeterminada',
  'Empresa SL o Nombre Autónomo': 'Empresa SL o Nom Autònom',
  'Cargando tus productos habituales...': 'Carregant els teus productes habituals...',
  'Quitar de favoritos': 'Treure dels preferits',
  Agotado: 'Exhaurit',

  // Cuenta: facturas
  'Descargar libro de facturas en formato CSV para tu asesor o gestoría':
    'Descarregar el llibre de factures en format CSV per al teu assessor o gestoria',
  '{count} documento': '{count} document',
  '{count} documentos': '{count} documents',
  'Sin impuestos': 'Sense impostos',
  'Cuota total IVA': 'Quota total d’IVA',
  'Cargando tus facturas...': 'Carregant les teves factures...',
  'Ver mis pedidos': 'Veure les meves comandes',
  'Listado de Facturas Oficiales': 'Llistat de factures oficials',
  Acciones: 'Accions',
  Factura: 'Factura',
  'Cerrar modal': 'Tancar la finestra',
  Emisor: 'Emissor',
  Destinatario: 'Destinatari',
  Concepto: 'Concepte',
  'Precio Ud.': 'Preu unit.',
  'Gastos de envío refrigerado a domicilio': 'Despeses d’enviament refrigerat a domicili',
  'Desglose Impositivo Oficial': 'Desglossament oficial d’impostos',
  Tipo: 'Tipus',
  'Base Imponible': 'Base imposable',
  'Cuota IVA': 'Quota d’IVA',
  'Método de pago:': 'Mètode de pagament:',
  'Abono en tienda / contra reembolso': 'Pagament a la botiga / contra reemborsament',
  'Total Factura:': 'Total de la factura:',

  // Boletín
  'Esta dirección ya se encontraba registrada en nuestro boletín.':
    'Aquesta adreça ja estava registrada al nostre butlletí.',
  '¡Gracias por suscribirte al boletín de Cal Sardà!':
    'Gràcies per subscriure’t al butlletí de Cal Sardà!',
  '¡Gracias por suscribirte al boletín gastronómico de Cal Sardà!':
    'Gràcies per subscriure’t al butlletí gastronòmic de Cal Sardà!',
  'Por favor, introduce una dirección de correo electrónico.':
    'Si us plau, introdueix una adreça de correu electrònic.',
  'Por favor, introduce una dirección de correo electrónico válida.':
    'Si us plau, introdueix una adreça de correu electrònic vàlida.',
  'Debes aceptar la política de privacidad para suscribirte.':
    'Has d’acceptar la política de privacitat per subscriure’t.',
  'No se ha podido completar la suscripción. Inténtalo de nuevo.':
    'No s’ha pogut completar la subscripció. Torna-ho a provar.',
  'Ha ocurrido un error inesperado al procesar la solicitud.':
    'S’ha produït un error inesperat en processar la sol·licitud.',

  // Nombres de los lotes con precio cerrado (también se ven en la cesta y en el pedido)
  'Caja lote: llénala con lo que quieras': 'Caixa lot: omple-la amb el que vulguis',
  'Lote de embutidos catalanes': 'Lot d’embotits catalans',
  'Lote de productos catalanes': 'Lot de productes catalans',
  'Lote de productos catalanes artesanos': 'Lot de productes catalans artesans',
  'Lote dulces catalanes Mercè 2026': 'Lot de dolços catalans Mercè 2026',
  'Lote especial chocolate gourmet': 'Lot especial xocolata gurmet',
  'Lote gourmet clásico': 'Lot gurmet clàssic',
  'Lote gourmet dulce con cava': 'Lot gurmet dolç amb cava',
  'Lote gourmet Navidad': 'Lot gurmet Nadal',
  'Lote gourmet tradicional': 'Lot gurmet tradicional',
  'Lote gourmet variado': 'Lot gurmet variat',
  'Lote Navidad gourmet': 'Lot Nadal gurmet',
  'Lote productos tradicionales de Navidad': 'Lot de productes tradicionals de Nadal',
  'Lote salado para regalo': 'Lot salat per regalar',
  'Lote selecto de productos artesanos': 'Lot selecte de productes artesans',
  'Lote turrón y cava rosado': 'Lot torró i cava rosat',
  'Lote vino blanco para regalar': 'Lot vi blanc per regalar',
  'Descargar Proforma PDF': 'Descarregar Proforma PDF',
  '¿Con qué combina mejor?': 'Amb què combina millor?',
  'Sin Gluten': 'Sense Gluten',
  'Sin Lactosa': 'Sense Lactosa',
  'Alérgenos presentes:': 'Al·lèrgens presents:',
  'Atención de alérgenos personales:': 'Atenció d’al·lèrgens personals:',
  'CAL SARDÀ · TIENDA': 'CAL SARDÀ · BOTIGA',
  Nuestra: 'La nostra',
  'selección.': 'selecció.',
  'Descubre una selección de productos tradicionales y gourmet escogidos por Cal Sardà.':
    'Descobreix una selecció de productes tradicionals i gurmet triats per Cal Sardà.',
  'Colmado familiar desde 1930 · Carrer Marina 237, Sagrada Família (Barcelona).':
    'Colmado familiar des de 1930 · Carrer Marina 237, Sagrada Família (Barcelona).',
  'Alérgenos & Dietas:': 'Al·lèrgens & Dietes:',
  'Cargando el catálogo completo…': 'Carregant el catàleg complet…',
  'No se pudo cargar el catálogo. Actualiza la página para intentarlo de nuevo.':
    'No s’ha pogut carregar el catàleg. Actualitza la pàgina per tornar-ho a intentar.',
  'Producto destacado por el Colmado Cal Sardà': 'Producte destacat pel Colmado Cal Sardà',
  Destacado: 'Destacat',
  'Apto para celíacos · Sin Gluten': 'Apte per a celíacs · Sense Gluten',
  'Apto intolerantes · Sin Lactosa': 'Apte intolerància · Sense Lactosa',
  'Páginas de productos': 'Pàgines de productes',
  'No hemos encontrado ningún producto disponible para la combinación de filtros seleccionada.':
    'No hem trobat cap producte disponible per a la combinació de filtres seleccionada.',
  '↺ Limpiar todos los filtros': '↺ Netejar tots els filtres',
  'Tu cuenta': 'El teu compte',
  'Bienvenido/a a tu área de Cal Sardà. Consulta el estado en vivo de tus pedidos y repite tus compras fácilmente.':
    'Benvingut/da a la teva àrea de Cal Sardà. Revisa l’estat en viu dels teus encàrrecs i repeteix les teves compres fàcilment.',
  Cliente: 'Client',
  'Accede al panel de control para gestionar pedidos y el catálogo del obrador.':
    'Accedeix al tauler de gestió d’encàrrecs i catàleg de l’obrador.',
  'Datos Personales': 'Dades Personals',
  'Editar datos': 'Editar dades',
  'Nombre y apellidos': 'Nom i cognoms',
  'Rol en la plataforma': 'Rol a la plataforma',
  'Administrador del Obrador': 'Administrador de l’Obrador',
  'Cliente Particular': 'Client Particular',
  'Utilizado para avisarte cuando tu pedido esté listo en Marina 237.':
    'Utilitzat per avisar-te quan el teu encàrrec estigui llest a Marina 237.',
  'El correo electrónico es tu identificador de acceso y no se puede modificar directamente.':
    'El correu electrònic és el teu identificador d’accés i no es pot modificar directament.',
  'Guardando...': 'Desant...',
  'Guardar cambios': 'Desar canvis',
  Cancelar: 'Cancel·lar',
  'Seguridad y Contraseña': 'Seguretat i Contrasenya',
  'Cambiar contraseña': 'Canviar contrasenya',
  'Tu contraseña está encriptada de forma segura. Puedes actualizarla en cualquier momento introduciendo tu clave actual.':
    'La teva contrasenya està encriptada de forma segura. Pots actualitzar-la en qualsevol moment introduint la teva contrasenya actual.',
  'Contraseña actual': 'Contrasenya actual',
  'Nueva contraseña (mínimo 8 caracteres)': 'Nova contrasenya (mínim 8 caràcters)',
  'Confirmar nueva contraseña': 'Confirmar nova contrasenya',
  'Actualizando...': 'Actualitzant...',
  'Actualizar contraseña': 'Actualitzar contrasenya',
  'Libreta de Direcciones': 'Llibreta d’Adreces',
  'Gestiona tus ubicaciones habituales de entrega a domicilio.':
    'Gestiona les teves ubicacions habituals de lliurament a domicili.',
  'Nueva dirección': 'Nova adreça',
  'Editar dirección': 'Editar adreça',
  'Nueva dirección de entrega': 'Nova adreça de lliurament',
  'Alias (ej. Casa, Trabajo)': 'Àlies (ex. Casa, Feina)',
  'Código Postal': 'Codi Postal',
  'Calle, número, piso, puerta': 'Carrer, número, pis, porta',
  Ciudad: 'Ciutat',
  Provincia: 'Província',
  'Marcar como dirección predeterminada': 'Marcar com a adreça predeterminada',
  'Guardar dirección': 'Desar adreça',
  Predeterminada: 'Predeterminada',
  Editar: 'Editar',
  'Datos Fiscales de Facturación': 'Dades Fiscals de Facturació',
  'Datos de tu empresa o actividad autónoma para la emisión automática de facturas oficiales con NIF/CIF desglosado.':
    'Dades de la teva empresa o activitat autònoma per a l’emissió automàtica de factures oficials amb NIF/CIF desglossat.',
  'Añadir NIF/CIF': 'Afegir NIF/CIF',
  'Razón Social / Empresa': 'Raó Social / Empresa',
  'NIF / CIF': 'NIF / CIF',
  'Domicilio Fiscal': 'Domicili Fiscal',
  'Aún no has configurado tus datos fiscales. Añade tu NIF/CIF si deseas recibir facturas oficiales deducibles.':
    'Encara no has configurat les teves dades fiscals. Afegeix el teu NIF/CIF si desitges rebre factures oficials deduebles.',
  'Razón Social o Nombre Fiscal': 'Raó Social o Nom Fiscal',
  'Dirección Fiscal': 'Adreça Fiscal',
  'Guardar datos fiscales': 'Desar dades fiscals',
  'Muy fino': 'Molt fi',
  Estándar: 'Estàndard',
  Grueso: 'Gruixut',
  'Al vacío (100 g)': 'Al buit (100 g)',
  'Al vacío (200 g)': 'Al buit (200 g)',
  'Papel tradicional': 'Paper tradicional',
  'Escribe tu correo electrónico.': 'Escriu el teu correu electrònic.',
  'Introduce un correo electrónico válido.': 'Introdueix un correu electrònic vàlid.',
  'Escribe tu contraseña.': 'Escriu la teva contrasenya.',
  'Introduce un correo electrónico válido para solicitar el enlace de restablecimiento.':
    'Introdueix un correu electrònic vàlid per sol·licitar l’enllaç de restabliment.',
  'El nombre no puede estar vacío.': 'El nom no pot estar buit.',
  'Perfil actualizado correctamente': 'Perfil actualitzat correctament',
  'Introduce tu contraseña actual.': 'Introdueix la teva contrasenya actual.',
  'La nueva contraseña debe tener al menos 8 caracteres.':
    'La nova contrasenya ha de tenir com a mínim 8 caràcters.',
  'Las nuevas contraseñas no coinciden.': 'Les noves contrasenyes no coincideixen.',
  'Contraseña cambiada con éxito': 'Contrasenya canviada amb èxit',
  'La calle, código postal y ciudad son obligatorios.':
    'El carrer, codi postal i ciutat són obligatoris.',
  'Dirección guardada con éxito': 'Adreça desada amb èxit',
  'Dirección eliminada correctamente': 'Adreça eliminada correctament',
  'Dirección predeterminada actualizada': 'Adreça predeterminada actualitzada',
  'El NIF/CIF y la razón social son obligatorios.': 'El NIF/CIF i la raó social són obligatoris.',
  'Datos fiscales guardados correctamente': 'Dades fiscals desades correctament',
  'Introduce primero tu correo electrónico para solicitar el restablecimiento.':
    'Introdueix primer el teu correu electrònic per sol·licitar el restabliment.',
  'Entrega a domicilio': 'Repartiment domicili',
  'Recogida colmado': 'Recollida obrador',
  Cerrado: 'Tancat',
  'Recogida en tienda física': 'Recollida a la botiga física',
  'Envío a domicilio': 'Enviament a domicili',
  'Descuento promocional': 'Descompte promocional',
  '0,00 € (Gratis)': '0,00 € (Gratuït)',
  'Aviso de salud (Alérgenos registrados en tu cuenta)':
    'Avís de salut (Al·lèrgens registrats al teu compte)',
  'Tu pedido contiene productos con los siguientes alérgenos que tienes marcados en tus preferencias: ':
    'La teva comanda conté productes amb els següents al·lèrgens que tens marcats a les teves preferències: ',
  'Nuestro equipo de obrador tomará las máximas precauciones en la preparación.':
    'El nostre equip d’obrador prendrà les màximes precaucions en la preparació.',
  'Instrucciones para el obrador y preparación': 'Instruccions per a l’obrador i preparació',
  'Ej: Corte muy fino, envasar al vacío en raciones...':
    'Ex: Tall molt fi, envasat al buit en racions...',
  'Tus preferencias de corte y envasado se cargan automáticamente.':
    'Les teves preferències de tall i envasat es carreguen automàticament.',
  'Instrucciones obrador:': 'Instruccions obrador:',
  'Código de cupón o promo': 'Codi de cupó promocional',
  Aplicar: 'Aplicar',
  'Código de tarjeta regalo (REGAL-CS-XXXX)': 'Codi de targeta regal (REGAL-CS-XXXX)',
  Canjear: 'Canviar',
  'Descuento aplicado': 'Descompte aplicat',
  'Tarjeta regalo aplicada': 'Targeta regal aplicada',
  'La fecha de entrega o recogida es obligatoria.':
    'La data de recollida o lliurament és obligatòria.',
  'Debes elegir una franja horaria concertada.': 'Has de triar una franja horària concertada.',
  'Esta franja ya no está disponible. Elige otra.':
    'Aquesta franja ja no està disponible. Tria’n una altra.',
  'Recogida en tienda (gratis)': 'Recollida a la botiga (gratuït)',
  'Envío gratuito': 'Enviament gratuït',
  '¡Cuenta creada correctamente!': 'Compte creat correctament!',
  'Tu sesión se ha iniciado automáticamente. Ya puedes disfrutar de todas las ventajas en Cal Sardà.':
    'La teva sessió s’ha iniciat automàticament. Ja pots gaudir de tots els avantatges a Cal Sardà.',
  'MI CUENTA': 'EL MEU COMPTE',
  'Los campos marcados con * son obligatorios.': 'Els camps marcats amb * són obligatoris.',
  'Escribe tu nombre.': 'Escriu el teu nom.',
  'La contraseña debe tener al menos 8 caracteres.':
    'La contrasenya ha de tenir com a mínim 8 caràcters.',
  'Las contraseñas no coinciden.': 'Les contrasenyes no coincideixen.',
  'Debes aceptar la política de privacidad.': 'Has d’acceptar la política de privacitat.',
  Inicio: 'Inici',
  'Lotes y Cestas': 'Lots i Cistelles',
  'Haz tu Lote': 'Fes el teu Lot',
  'HAZ TU LOTE · OBRADOR DESDE 1930': 'FES EL TEU LOT · OBRADOR DES DE 1930',
  'Paso 1: Estuche': 'Pas 1: Estoig',
  Estuche: 'Estoig',
  'Paso 2: Productos': 'Pas 2: Productes',
  'Paso 3: Dedicatoria': 'Pas 3: Dedicatòria',
  Dedicatoria: 'Dedicatòria',
  'PASO 1 DE 3': 'PAS 1 DE 3',
  'Selecciona la base artesanal para presentar tu regalo gourmet.':
    'Selecciona la base artesanal per presentar el teu regal gurmet.',
  Seleccionado: 'Seleccionat',
  'Elegir estuche': 'Triar estoig',
  'PASO 2 DE 3': 'PAS 2 DE 3',
  'Añade al lote tus embutidos de bellota, quesos curados de pastor, conservas y vinos favoritos.':
    'Afegeix al lot els teus pernils de gla, formatges curats de pastor, conserves i vins preferits.',
  'Quitar una unidad de ': 'Treure una unitat de ',
  'Añadir una unidad de ': 'Afegir una unitat de ',
  'PASO 3 DE 3': 'PAS 3 DE 3',
  'Personaliza una tarjeta artesana que imprimiremos e incluiremos dentro del estuche.':
    'Personalitza una targeta artesana que imprimirem i inclourem dins l’estoig.',
  'Mensaje del Regalo': 'Missatge del Regal',
  'Ej. Familia Gómez o Àlex': 'Ex. Família Gómez o Àlex',
  'Ej. Montserrat o Abuela Carmen': 'Ex. Montserrat o Àvia Carme',
  'Escribe aquí tu dedicatoria para el destinatario...':
    'Escriu aquí la teva dedicatòria per al destinatari...',
  'Contenido de tu lote': 'Contingut del teu lot',
  'Estuche:': 'Estoig:',
  'COLMADO FAMILIAR · DESDE 1930': 'COLMADO FAMILIAR · DES DE 1930',
  Para: 'Per a',
  '«Esperamos que disfrutes de esta selección artesanal del colmado, preparada especialmente para ti.»':
    '«Esperem que gaudeixis d’aquesta selecció artesanal del colmado, preparada especialment per a tu.»',
  'Con cariño,': 'Amb afecte,',
  'Productos →': 'Productes →',
  'Dedicatoria →': 'Dedicatòria →',
  'Añadir a la cesta': 'Afegir a la cistella',
  'Tarjeta Regalo': 'Targeta Regal',
  'OBRADOR Y COLMADO · DESDE 1930': 'OBRADOR I COLMADO · DES DE 1930',
  'Mínimo 10': 'Mínim 10',
  'Ej. Montserrat Puig': 'Ex. Montserrat Puig',
  'Tu nombre o empresa': 'El teu nom o empresa',
  '¡Esperamos que disfrutes de una compra tradicional en Cal Sardà!':
    'Esperem que gaudeixis d’una compra tradicional a Cal Sardà!',
  'DESDE 1930 · SAGRADA FAMÍLIA': 'DES DE 1930 · SAGRADA FAMÍLIA',
  'SALDO REGALO': 'SALDO REGAL',
  'Comprar otra tarjeta': 'Comprar una altra targeta',
  'Ir a la tienda online →': 'Anar a la botiga online →',
  'Introduce el código de tu tarjeta regalo (ej. REGAL-CS-50 o REGAL-CS-1930) para comprobar en tiempo real el saldo disponible.':
    'Introdueix el codi de la teva targeta regal (ex. REGAL-CS-50 o REGAL-CS-1930) per comprovar en temps real el saldo disponible.',
  'TARJETA ACTIVA': 'TARGETA ACTIVA',
  'Código:': 'Codi:',
  'Destinatario:': 'Destinatari:',
  'Emitida por:': 'Emesa per:',
  'Importe inicial:': 'Import inicial:',
  'Comprar en el colmado →': 'Comprar al colmado →',
  'El día a día en la tienda familiar': 'El dia a dia a la botiga familiar',
  Añadir: 'Afegir',
  'CONSEJO DEL COLMADO · DESDE 1930': 'CONSELL DEL COLMADO · DES DE 1930',
  'Maridajes artesanales seleccionados por la familia Sardà para disfrutar al máximo:':
    'Maridatges artesanals seleccionats per la família Sardà per gaudir al màxim:',
  'Este idioma todavía no está disponible.': 'Aquest idioma encara no està disponible.',
  'Este producto contiene {allergens} (registrado en tus intolerancias).':
    'Aquest producte conté {allergens} (marcat a les teves preferències).',
  'Atención: contiene alérgenos registrados en tus preferencias ({allergens})':
    'Atenció: conté al·lèrgens registrats a les teves preferències ({allergens})',
  '⚠️ Atención: {name} contiene {allergens} (alérgeno registrado). Añadido a la cesta ({quantity}).':
    '⚠️ Atenció: {name} conté {allergens} (al·lèrgen marcat). Afegit a la cistella ({quantity}).',
  '{name} añadido a la cesta. Cantidad: {quantity}.':
    '{name} afegit a la cistella. Quantitat: {quantity}.',
  '¡{name} añadido a la cesta!': '{name} afegit a la cistella!',
  '{name} añadido a la cesta': '{name} afegit a la cistella',
  'Una selección': 'Una selecció',
  'para disfrutar en casa.': 'per gaudir a casa.',
  'Nº Factura': 'Núm. Factura',
  Pedido: 'Comanda',
  'Fecha Emisión': 'Data Emissió',
  'Cliente / Razón Social': 'Client / Raó Social',
  'Base Imponible (€)': 'Base Imposable (€)',
  'IVA Total (€)': 'IVA Total (€)',
  'Total Factura (€)': 'Total Factura (€)',
  'Método de Pago': 'Mètode de Pagament',
  Modalidad: 'Modalitat',
  Domingo: 'Diumenge',
  Lunes: 'Dilluns',
  Martes: 'Dimarts',
  Miércoles: 'Dimecres',
  Jueves: 'Dijous',
  Viernes: 'Divendres',
  Sábado: 'Dissabte',
  'descanso semanal': 'descans setmanal',
  'Barcelona ciudad ({cost} €)': 'Barcelona ciutat ({cost} €)',
  'Cataluña ({cost} €)': 'Catalunya ({cost} €)',
  'Resto península ({cost} €)': 'Resta península ({cost} €)',
  'Estimado ({cost} €)': 'Estimat ({cost} €)',
  'Cupón {code} aplicado con éxito: {discount}': 'Cupó {code} aplicat: {discount}',
  'Tarjeta {code} aplicada con éxito: -{amount} € (Saldo restante: {balance} €)':
    'Targeta {code} aplicada: -{amount} € (Saldo restant: {balance} €)',
  'El reparto a domicilio requiere un mínimo de 24 horas de antelación.':
    'El repartiment a domicili requereix un mínim de 24 hores d’antelació.',
  'La fecha seleccionada no cumple el margen mínimo de preparación (mín. 2h).':
    'La data seleccionada no compleix el marge mínim de preparació (mín. 2h).',
  'Se ha producido un error al registrar el pedido{reference}. Si se realizó algún cargo, se ha solicitado la anulación automática. Por favor, contacta con nosotros.':
    "S'ha produït un error en enregistrar la comanda{reference}. Si s'ha realitzat cap càrrec, s'ha sol·licitat l'anul·lació automàtica. Si us plau, posa't en contacte amb nosaltres.",
  '¡Encargo confirmado': 'Encàrrec confirmat',
  'con éxito!': 'amb èxit!',
  'Muchas gracias,': 'Moltes gràcies,',
  'Hemos recibido tu solicitud con total éxito. Nuestro equipo en tienda ya se encuentra preparando tus productos artesanos.':
    'Hem rebut la teva sol·licitud amb total èxit. El nostre equip a la botiga ja es troba preparant els teus productes artesans.',
  'Sin cobros anticipados en la web:': 'Sense cobraments anticipats al web:',
  'se abona según la modalidad indicada (en tienda física al recoger o Bizum/contra reembolso en domicilio).':
    "s'abona segons la modalitat indicada (a la botiga física en recollir o Bizum/contra reemborsament a domicili).",
  'Caja de madera serigrafiada Cal Sardà': 'Caixa de fusta serigrafiada Cal Sardà',
  'Cesta de mimbre tradicional': 'Cistella de vímet tradicional',
  'Estuche de cartón kraft sostenible': 'Estoig de cartró kraft sostenible',
  'Elegante caja de pino macizo con grabado del logotipo tradicional de 1930.':
    'Elegent caixa de pi massís amb gravat del logotip tradicional de 1930.',
  'Cesta artesana tejida a mano con asas de cuero y base acolchada.':
    'Cistella artesana teixida a mà amb nanses de cuir i base encoixinada.',
  'Presentación ecológica y reciclable con lazo de rafia natural.':
    'Presentació ecològica i reciclable amb llaç de ràfia natural.',
  'Lote a medida Cal Sardà ({packaging})': 'Lot a mida Cal Sardà ({packaging})',
};
