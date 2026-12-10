export type OtpPurpose = 'verify-email' | 'reset-password';
export interface RenderedEmail { subject: string; preheader: string; text: string; html: string; }

const copy: Record<OtpPurpose, { subject: string; title: string; intro: string; preheader: string }> = {
  'verify-email': {
    subject: 'Tu código para confirmar tu correo en MarketNear',
    title: 'Confirma tu correo',
    intro: '¡Qué gusto que te unas a tu comunidad! Escribe este código en MarketNear para activar tu cuenta.',
    preheader: 'Tu código de confirmación vence en 10 minutos.',
  },
  'reset-password': {
    subject: 'Tu código para restablecer tu contraseña de MarketNear',
    title: 'Restablece tu contraseña',
    intro: 'Recibimos una solicitud para crear una nueva contraseña. Escribe este código en MarketNear para continuar.',
    preheader: 'Tu código para crear una nueva contraseña vence en 10 minutos.',
  },
};

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export function renderOtpEmail(code: string, purpose: OtpPurpose, origin?: string): RenderedEmail {
  if (!/^[0-9]{6}$/.test(code)) throw new Error('Código OTP inválido.');
  const c = copy[purpose];
  const base = origin?.replace(/\/+$/, '');
  const privacy = base ? base + '/#/privacidad' : null;
  const text = [
    'MarketNear · ' + c.title, '',
    c.intro, '',
    'Tu código: ' + code, '',
    'Vence en 10 minutos. No lo compartas con nadie: el equipo de MarketNear nunca te lo pedirá.',
    'Si no lo solicitaste, ignora este mensaje; tu cuenta sigue segura.', '',
    privacy ? 'Aviso de privacidad: ' + privacy : '',
    'MarketNear · Huauchinango & Xicotepec, Puebla',
  ].filter((line, i, all) => line !== '' || all[i - 1] !== '').join('\n');
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(c.subject)}</title></head>
<body style="margin:0;padding:0;background:#eef3fb;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1d2b45;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escape(c.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3fb;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 6px 24px rgba(20,60,130,.08);">
<tr><td style="background:linear-gradient(135deg,#0f3a8a,#1559d6 60%,#1d8a8a);background-color:#1559d6;padding:26px 32px;">
<span style="font-size:24px;font-weight:800;color:#ffffff;letter-spacing:-.3px;">Market<span style="color:#7ee2b8;">Near</span></span>
<div style="font-size:12px;color:#d6e4ff;margin-top:4px;letter-spacing:.08em;text-transform:uppercase;">Huauchinango &amp; Xicotepec</div>
</td></tr>
<tr><td style="padding:32px 32px 8px;">
<h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#0f2a5c;">${escape(c.title)}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4a5a71;">${escape(c.intro)}</p>
<div style="background:#f2f7ff;border:1px solid #d7e3f7;border-radius:14px;padding:22px 12px;text-align:center;">
<div style="font-size:12px;color:#6b7c95;letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px;">Tu código</div>
<div style="font-size:38px;font-weight:800;letter-spacing:8px;color:#0f2a5c;font-family:Consolas,'Courier New',monospace;">${code}</div>
<div style="font-size:13px;color:#6b7c95;margin-top:8px;">Vence en <strong>10 minutos</strong></div>
</div>
</td></tr>
<tr><td style="padding:20px 32px 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff8e6;border-radius:12px;"><tr><td style="padding:14px 16px;font-size:13px;line-height:1.55;color:#6b5a1e;">
<strong>No compartas este código.</strong> El equipo de MarketNear nunca te lo pedirá por chat, teléfono ni correo. Si no lo solicitaste, ignora este mensaje: tu cuenta sigue segura.
</td></tr></table>
</td></tr>
<tr><td style="padding:18px 32px 26px;border-top:1px solid #e6edf8;font-size:12px;line-height:1.6;color:#8090a8;text-align:center;">
MarketNear · Conecta cerca. Comparte mejor.<br>Puebla, México${privacy ? `<br><a href="${escape(privacy)}" style="color:#1559d6;text-decoration:underline;">Aviso de privacidad</a>` : ''}
</td></tr>
</table>
</td></tr></table>
</body></html>`;
  return { subject: c.subject, preheader: c.preheader, text, html };
}
