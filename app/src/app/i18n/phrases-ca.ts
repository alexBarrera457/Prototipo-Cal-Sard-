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
};
