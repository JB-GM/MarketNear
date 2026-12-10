import { Brand, Icon, PageHeading } from '../components.js';
import { useTheme, type ThemePreference } from '../theme.js';

export function Settings({ back }: { back?: () => void }) {
  const { preference, setPreference, error } = useTheme();
  return <div className="settings-page">
    {back && <button className="text-button" onClick={back}>← Volver al acceso</button>}
    <PageHeading eyebrow="TU EXPERIENCIA" title="Hazlo a tu manera">Tu espacio, tu estilo. Conoce lo que estamos preparando para tu comunidad.</PageHeading>
    <div className="settings-layout"><section className="panel settings-panel"><span className="section-emblem"><Icon name="sliders" size={24}/></span><h2>Apariencia</h2><p>Elige el tema que va contigo. Lo recordaremos en este navegador.</p>
      <fieldset className="theme-choices"><legend>Tema de la aplicación</legend>{([{ value: 'light', label: 'Claro', caption: 'Luz para descubrir' }, { value: 'dark', label: 'Oscuro', caption: 'Cómodo al anochecer' }, { value: 'system', label: 'Automático', caption: 'Sigue a tu dispositivo' }] as const).map(option =>
        <label key={option.value} className={'theme-option ' + option.value}><input type="radio" name="appearance" value={option.value} checked={preference === option.value} onChange={() => setPreference(option.value as ThemePreference)}/><span className="theme-preview" aria-hidden="true"><i/><i/><i/></span><strong>{option.label}</strong><small>{option.caption}</small></label>)}</fieldset>
      {error && <p role="status">{error}</p>}
    </section><section className="panel settings-panel about-panel"><Brand/><h2>Lo mejor está cerca.</h2><p>MarketNear conecta productos, servicios y oportunidades con las personas de tu comunidad.</p><span className="status-pill">Versión 0.3.0 · Web</span><p>Trabajamos con zonas aproximadas. No compartas contraseñas ni códigos de verificación.</p></section></div>
    <section className="plans-section" aria-labelledby="plans-title"><div className="plans-heading"><div><p className="eyebrow">IMPULSA LO TUYO</p><h2 id="plans-title">Haz que te encuentren.</h2><p>Estamos preparando nuevas formas de dar visibilidad a lo que ofreces.</p></div><span className="coming-badge">Planes de pago · Próximamente</span></div>
      <div className="plan-grid">{[{ name: 'Gratis', tag: 'Disponible', icon: 'leaf' as const, text: 'Conecta con tu comunidad, a tu ritmo.', features: ['Publicar productos y servicios', 'Explorar por zona y categoría', 'Conversar con otras personas'] }, { name: 'Impulso', tag: 'Próximamente', icon: 'star' as const, text: 'Dale un escaparate a tus oportunidades.', features: ['Espacios para destacar publicaciones', 'Promoción relevante en tu zona', 'Beneficios por anunciar al lanzamiento'] }, { name: 'Negocio', tag: 'Próximamente', icon: 'bag' as const, text: 'Un próximo paso para comercios locales.', features: ['Más espacios de promoción', 'Visibilidad para tu comercio', 'Beneficios por anunciar al lanzamiento'] }].map(plan =>
        <article key={plan.name} className={'plan-card ' + (plan.name === 'Impulso' ? 'plan-featured' : '')}><div className="plan-card-top"><span className="section-emblem"><Icon name={plan.icon} size={26}/></span><span className="coming-badge">{plan.tag}</span></div><h3>{plan.name}</h3><p>{plan.text}</p><ul>{plan.features.map(feature => <li key={feature}><Icon name="check" size={17}/>{feature}</li>)}</ul><p className="plan-note">{plan.name === 'Gratis' ? 'Tus funciones actuales siguen disponibles.' : 'Precios y condiciones por anunciar.'}</p></article>)}</div>
      <p className="plans-disclaimer">Los planes de pago aún no están disponibles. No se realizan cobros ni se modifica la posición de las publicaciones.</p>
    </section>
    <section className="panel settings-panel support-panel"><div><span className="section-emblem"><Icon name="chat" size={24}/></span><h2>Estamos para orientarte</h2><p>Resuelve las dudas más frecuentes sobre MarketNear.</p><span className="coming-badge">Contacto de soporte</span><p><a href="mailto:correogenenal@gmail.com?subject=Soporte%20MarketNear">correogenenal@gmail.com</a></p><div className="legal-links"><a className="button secondary" href="#/privacidad">Aviso de privacidad</a><a className="button secondary" href="#/terminos">Términos y condiciones</a></div></div><div className="faq-list">
      <details><summary>No recibí el código de confirmación</summary><p>Revisa la carpeta de spam y que el correo esté bien escrito. Espera el tiempo indicado antes de solicitar otro código.</p></details>
      <details><summary>Olvidé mi contraseña</summary><p>Cierra sesión y selecciona «Olvidé mi contraseña» en el acceso para recibir un código y crear una nueva.</p></details>
      <details><summary>Tengo un problema con una publicación</summary><p>Abre el anuncio y usa la opción de reportar. Si necesitas acordar una entrega, utiliza el chat con la persona que publica.</p></details>
      <details><summary>¿Cómo puedo destacar un anuncio?</summary><p>Esta opción todavía está en preparación. Anunciaremos los precios y condiciones antes de habilitarla.</p></details>
    </div></section>
  </div>;
}
