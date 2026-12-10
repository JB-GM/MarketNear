import type { ReactNode } from 'react';
import { PageHeading } from '../components.js';

export type LegalDoc = 'privacy' | 'terms';
export const LEGAL_UPDATED = '9 de diciembre de 2026';
const SUPPORT = 'correogenenal@gmail.com';
const mail = <a href={'mailto:' + SUPPORT + '?subject=Privacidad%20MarketNear'}>{SUPPORT}</a>;
type Section = { id: string; title: string; body: ReactNode };

const privacy: Section[] = [
  { id: 'responsable', title: '1. Quién es responsable de tus datos', body: <p>El equipo de MarketNear («MarketNear», «nosotros»), con domicilio en Huauchinango, Puebla, México, es responsable del tratamiento de tus datos personales conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares. Para cualquier asunto de privacidad escríbenos a {mail}.</p> },
  { id: 'datos', title: '2. Qué datos tratamos', body: <><p>Solo pedimos lo necesario para que la comunidad funcione:</p><ul>
    <li><strong>Cuenta:</strong> correo electrónico y contraseña. La contraseña se guarda cifrada con una función de resumen (scrypt); nadie puede leerla, ni siquiera nosotros.</li>
    <li><strong>Perfil:</strong> el nombre que eliges y tu zona (por ejemplo, «Huauchinango Centro»). <strong>No usamos GPS</strong> ni guardamos tu ubicación exacta.</li>
    <li><strong>Publicaciones:</strong> título, descripción, categoría, precio, zona y fotos. Las fotos se convierten a WebP y se les quitan los metadatos (como la ubicación de la cámara).</li>
    <li><strong>Interacciones:</strong> los mensajes de chat, el estado de cada acuerdo, las reseñas y los reportes que envías.</li>
    <li><strong>Datos técnicos:</strong> la dirección IP se usa solo de forma temporal para limitar abusos (por ejemplo, intentos repetidos de acceso). Los registros del servidor no guardan tu IP, contraseñas, códigos ni el contenido de tus mensajes.</li>
  </ul><p>No solicitamos datos personales sensibles. Te pedimos no incluir en tus publicaciones ni en el chat datos como tu domicilio exacto, documentos oficiales o información bancaria.</p></> },
  { id: 'finalidades', title: '3. Para qué los usamos', body: <><p><strong>Finalidades necesarias</strong> para darte el servicio:</p><ul>
    <li>Crear y proteger tu cuenta, confirmar tu correo y ayudarte a recuperar tu contraseña.</li>
    <li>Mostrar tus publicaciones a la comunidad y calcular distancias aproximadas entre zonas.</li>
    <li>Permitir que converses con otras personas, completes acuerdos y dejes reseñas.</li>
    <li>Atender reportes, prevenir fraudes y mantener la seguridad de la plataforma.</li>
    <li>Responder tus solicitudes de soporte y de privacidad.</li>
  </ul><p>Hoy <strong>no usamos tus datos para publicidad</strong> ni los vendemos. Si en el futuro agregamos finalidades secundarias (por ejemplo, avisos sobre los planes de pago), te lo informaremos antes y podrás negarte sin perder el servicio.</p></> },
  { id: 'visible', title: '4. Qué ven otras personas', body: <ul>
    <li>Tu <strong>nombre</strong>, tus publicaciones (con su zona y distancia aproximada) y las reseñas que recibes.</li>
    <li>Los mensajes del chat solo los ven las dos personas de esa conversación.</li>
    <li>Tu <strong>correo electrónico nunca se muestra</strong> a otras personas, y la zona de tu perfil tampoco: solo se ve la zona que eliges en cada publicación.</li>
  </ul> },
  { id: 'proveedores', title: '5. Con quién compartimos datos', body: <><p>No vendemos ni rentamos tus datos. Para operar usamos proveedores que los tratan por nuestra cuenta y bajo nuestras instrucciones:</p><ul>
    <li><strong>Render</strong> (alojamiento de la aplicación y de las fotos).</li>
    <li><strong>MongoDB Atlas</strong> (base de datos).</li>
    <li><strong>Google · Gmail</strong> (envío de los correos con tus códigos).</li>
  </ul><p>Estos proveedores pueden almacenar datos en servidores fuera de México, por ejemplo en Estados Unidos. Solo compartiríamos datos con autoridades cuando una ley o una orden legítima lo exija.</p></> },
  { id: 'arco', title: '6. Tus derechos (ARCO) y cómo ejercerlos', body: <><p>Puedes <strong>acceder</strong> a tus datos, <strong>rectificarlos</strong>, <strong>cancelarlos</strong> (incluida la eliminación de tu cuenta), <strong>oponerte</strong> a su uso o <strong>revocar tu consentimiento</strong>. Tu nombre y tu zona puedes cambiarlos tú mismo en «Mi perfil».</p><p>Para lo demás, escribe a {mail} desde el correo de tu cuenta e indica: tu nombre, el derecho que quieres ejercer, una descripción clara de lo que solicitas y, si lo pedimos, un documento que acredite tu identidad. Te responderemos en un plazo máximo de 20 días hábiles y, si procede, aplicaremos el cambio dentro de los 15 días hábiles siguientes.</p></> },
  { id: 'conservacion', title: '7. Cuánto tiempo los conservamos', body: <ul>
    <li>Tus datos de cuenta y perfil, mientras tu cuenta esté activa.</li>
    <li>Los códigos de verificación vencen y se eliminan a los 10 minutos.</li>
    <li>Las publicaciones cerradas o retiradas dejan de mostrarse, pero podemos conservarlas por un tiempo razonable para atender reportes, aclaraciones u obligaciones legales.</li>
    <li>Al eliminar tu cuenta, borraremos o anonimizaremos tus datos, salvo lo que debamos conservar por ley.</li>
  </ul> },
  { id: 'seguridad', title: '8. Seguridad', body: <p>Toda la comunicación viaja cifrada por HTTPS. Las contraseñas se guardan con un resumen criptográfico, los códigos vencen a los 10 minutos y aplicamos límites contra intentos repetidos. Ningún sistema es infalible: protege tu contraseña y <strong>nunca compartas tus códigos</strong>. El equipo de MarketNear jamás te los pedirá.</p> },
  { id: 'navegador', title: '9. Almacenamiento en tu navegador', body: <p>No usamos cookies de publicidad ni herramientas de rastreo. Tu sesión se guarda en el almacenamiento de la pestaña (se borra al cerrarla) y el tema que eliges (claro u oscuro) se guarda en tu navegador.</p> },
  { id: 'menores', title: '10. Menores de edad', body: <p>MarketNear está dirigido a personas mayores de 18 años. Si detectamos una cuenta de un menor de edad, podremos eliminarla.</p> },
  { id: 'cambios', title: '11. Cambios a este aviso', body: <p>Si este aviso cambia, publicaremos la nueva versión en esta misma página con su fecha de actualización. Si el cambio es importante, también te avisaremos dentro de la aplicación.</p> },
];

const terms: Section[] = [
  { id: 'aceptacion', title: '1. Aceptación', body: <p>Al crear una cuenta o usar MarketNear aceptas estos Términos y condiciones y el <a href="#/privacidad">Aviso de privacidad</a>. Si no estás de acuerdo, por favor no uses la plataforma.</p> },
  { id: 'servicio', title: '2. Qué es MarketNear', body: <p>MarketNear es una plataforma para que las personas de Huauchinango, Xicotepec y sus alrededores publiquen artículos y servicios y se pongan en contacto. <strong>MarketNear no vende, no compra, no cobra comisiones y no procesa pagos.</strong> Los acuerdos, pagos y entregas son solo entre las personas que participan.</p> },
  { id: 'cuenta', title: '3. Tu cuenta', body: <ul>
    <li>Debes tener al menos 18 años y dar información verdadera.</li>
    <li>Eres responsable de lo que ocurra con tu cuenta. Usa una contraseña segura y no la compartas.</li>
    <li>Usa un nombre que te identifique de forma honesta; no te hagas pasar por otra persona o negocio.</li>
  </ul> },
  { id: 'publicaciones', title: '4. Tus publicaciones', body: <ul>
    <li>Publica solo artículos que te pertenezcan o servicios que realmente ofrezcas.</li>
    <li>Describe con honestidad el estado, el precio y los detalles. Usa fotos reales o sobre las que tengas derechos.</li>
    <li>No incluyas datos personales en el título, la descripción ni las fotos.</li>
    <li>Cierra o retira tu publicación cuando ya no esté disponible.</li>
  </ul> },
  { id: 'prohibido', title: '5. Lo que no está permitido', body: <><p>No se permite publicar, ofrecer ni promover:</p><ul>
    <li>Armas, municiones, explosivos, drogas o sustancias ilegales.</li>
    <li>Medicamentos que requieren receta, alcohol o tabaco para menores de edad.</li>
    <li>Animales silvestres o especies protegidas, y artículos robados, falsificados o «piratas».</li>
    <li>Contenido sexual, violento, discriminatorio o que acose a otras personas.</li>
    <li>Servicios ilegales, esquemas de fraude, «pirámides» o cobros por adelantado engañosos.</li>
    <li>Spam, publicaciones duplicadas o datos personales de terceros.</li>
  </ul></> },
  { id: 'chat', title: '6. Chat, acuerdos y reseñas', body: <ul>
    <li>Trata a los demás con respeto. Usa el chat solo para hablar sobre la publicación.</li>
    <li>Quien vende puede marcar el acuerdo como completado; después ambas personas pueden dejar una reseña.</li>
    <li>Las reseñas deben ser honestas y basadas en una experiencia real. No se permiten reseñas falsas ni a cambio de beneficios.</li>
  </ul> },
  { id: 'seguridad', title: '7. Recomendaciones de seguridad', body: <ul>
    <li>Reúnete en lugares públicos y concurridos, de preferencia de día, y si puedes ve acompañado.</li>
    <li>Revisa el artículo antes de pagar y evita pagar por adelantado a personas que no conoces.</li>
    <li>Nunca compartas tus contraseñas, los códigos de verificación ni tus datos bancarios.</li>
    <li>Si algo te parece sospechoso, usa la opción de reportar.</li>
  </ul> },
  { id: 'moderacion', title: '8. Reportes y moderación', body: <p>Puedes reportar publicaciones que incumplan estos términos. Podemos revisar los reportes, retirar contenido y suspender o cancelar cuentas que incumplan estos términos o pongan en riesgo a la comunidad, aun sin aviso previo cuando el caso lo amerite.</p> },
  { id: 'planes', title: '9. Planes de pago', body: <p>Los planes «Impulso» y «Negocio» todavía no están disponibles. Hoy no se realizan cobros. Antes de habilitarlos publicaremos sus precios y condiciones, y tú decidirás si los contratas.</p> },
  { id: 'propiedad', title: '10. Propiedad intelectual', body: <p>La marca, el diseño y el software de MarketNear nos pertenecen. Lo que publicas sigue siendo tuyo, pero nos das permiso, sin costo y mientras esté publicado, para mostrarlo dentro de la plataforma.</p> },
  { id: 'responsabilidad', title: '11. Limitación de responsabilidad', body: <p>MarketNear se ofrece «tal como está». No garantizamos la calidad, legalidad ni existencia de los artículos y servicios publicados, ni el cumplimiento de los acuerdos entre usuarios. En la medida en que la ley lo permita, no somos responsables por daños derivados de las operaciones entre usuarios. Nada de esto limita los derechos que te reconoce la Ley Federal de Protección al Consumidor.</p> },
  { id: 'cambios', title: '12. Cambios y vigencia', body: <p>Podemos actualizar estos términos. Publicaremos la nueva versión aquí con su fecha; si sigues usando MarketNear después del cambio, aceptas la versión vigente. Puedes dejar de usar la plataforma y solicitar la eliminación de tu cuenta en cualquier momento.</p> },
  { id: 'ley', title: '13. Ley aplicable y contacto', body: <p>Estos términos se rigen por las leyes de los Estados Unidos Mexicanos. Cualquier controversia se atenderá ante los tribunales competentes del estado de Puebla. Para dudas, escríbenos a {mail}.</p> },
];

export function Legal({ doc, back }: { doc: LegalDoc; back?: () => void }) {
  const isPrivacy = doc === 'privacy';
  const sections = isPrivacy ? privacy : terms;
  return <article className="legal-page">
    {back ? <button className="text-button back-link" onClick={back}>← Volver</button> : <a className="back-link" href="#/ajustes">← Ajustes y ayuda</a>}
    <PageHeading eyebrow="POLÍTICAS DE MARKETNEAR" title={isPrivacy ? 'Aviso de privacidad' : 'Términos y condiciones'}>Última actualización: {LEGAL_UPDATED}.</PageHeading>
    <nav className="legal-switch" aria-label="Documentos legales"><a href="#/privacidad" aria-current={isPrivacy ? 'page' : undefined}>Aviso de privacidad</a><a href="#/terminos" aria-current={!isPrivacy ? 'page' : undefined}>Términos y condiciones</a></nav>
    <p className="legal-summary panel">{isPrivacy
      ? <>En corto: pedimos solo tu correo, tu nombre y tu zona; <strong>no usamos GPS</strong>, tu correo nunca se muestra a otras personas y no vendemos tus datos.</>
      : <>En corto: MarketNear te conecta con personas de tu comunidad, pero <strong>no participa en los pagos ni en las entregas</strong>. Publica con honestidad, trata a los demás con respeto y cuida tu seguridad.</>}</p>
    <div className="legal-sections">{sections.map(section => <section key={section.id} id={'legal-' + section.id} className="panel legal-section"><h2>{section.title}</h2>{section.body}</section>)}</div>
  </article>;
}
