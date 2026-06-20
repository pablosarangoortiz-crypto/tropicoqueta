// netlify/functions/reserva.js
// Recibe los datos del formulario de reservas de Tropicoqueta,
// genera una referencia única y envía el aviso por email con Nodemailer.

const nodemailer = require('nodemailer');

function generarReferencia() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `TC-${timestamp}-${random}`;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ ok: false, error: 'Método no permitido.' })
    };
  }

  let data;
  try {
    data = JSON.parse(event.body || '{}');
  } catch (err) {
    return {
      statusCode: 400,
      body: JSON.stringify({ ok: false, error: 'No se pudo leer la reserva.' })
    };
  }

  // Nombres de campo exactos tal y como salen del formulario en tropicoqueta.html
  const {
    nombre = '',
    telefono = '',
    email = '',
    fecha = '',
    hora = '',
    personas = '',
    ocasion = '',
    comentario = ''
  } = data;

  if (!nombre || !telefono || !email || !fecha || !hora || !personas) {
    return {
      statusCode: 400,
      body: JSON.stringify({ ok: false, error: 'Faltan datos obligatorios de la reserva.' })
    };
  }

  const referencia = generarReferencia();

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD
    }
  });

  const cuerpo = [
    'Nueva reserva recibida',
    `Referencia: ${referencia}`,
    `Nombre: ${nombre}`,
    `Teléfono: ${telefono}`,
    `Email: ${email}`,
    `Fecha: ${fecha}`,
    `Hora: ${hora}`,
    `Personas: ${personas}`,
    `Ocasión: ${ocasion || '—'}`,
    `Comentarios: ${comentario || '—'}`
  ].join('\n');

  try {
    await transporter.sendMail({
      from: `"Tropicoqueta — Reservas" <${process.env.GMAIL_USER}>`,
      to: process.env.GMAIL_USER,
      replyTo: email,
      subject: 'Nueva reserva Tropicoqueta',
      text: cuerpo
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, referencia })
    };
  } catch (err) {
    console.error('Error enviando email de reserva:', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: 'No se pudo enviar el correo de la reserva.' })
    };
  }
};
