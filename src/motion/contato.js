// Formulário de contato: valida no navegador e abre o WhatsApp com a mensagem já escrita.
// O envio é do visitante para o WhatsApp — o site não guarda nada. Sem número configurado,
// o formulário avisa e não abre nada (src/config.js).
import { linkWhatsApp } from '../config.js';

const validos = {
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  texto: (v) => v.trim().length >= 2,
};
const reserva = {
  email: { vazio: 'Precisamos do seu e-mail.', ruim: 'Esse e-mail parece incompleto.' },
  texto: { vazio: 'Preencha este campo.', ruim: 'Confira este campo.' },
};
const tipo = (el) => (el.type === 'email' ? 'email' : 'texto');

export function iniciarContato() {
  const form = document.querySelector('[data-contato]');
  if (!form) return;
  const campos = [...form.querySelectorAll('.campo')];
  const ok = form.querySelector('.form__ok');
  const okLink = form.querySelector('[data-ok-link]');
  const aviso = form.querySelector('[data-wa-aviso]');

  function checar(campo, mostrar) {
    const el = campo.querySelector('input, textarea');
    const t = tipo(el);
    const msg = !el.value.trim()
      ? (el.dataset.opcional !== undefined ? '' : el.dataset.vazio || reserva[t].vazio)
      : !validos[t](el.value)
        ? el.dataset.ruim || reserva[t].ruim
        : '';
    if (mostrar) {
      campo.classList.toggle('is-erro', !!msg);
      campo.querySelector('.campo__erro').textContent = msg;
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    return !msg;
  }

  campos.forEach((campo) => {
    const el = campo.querySelector('input, textarea');
    el.addEventListener('input', () => {
      campo.classList.toggle('is-cheio', el.value.length > 0);
      if (campo.classList.contains('is-erro')) checar(campo, true);
    });
    el.addEventListener('blur', () => { if (el.value) checar(campo, true); });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let primeiro = null;
    campos.forEach((campo) => {
      if (!checar(campo, true)) {
        primeiro = primeiro || campo;
        campo.classList.remove('is-treme');
        void campo.offsetWidth;
        campo.classList.add('is-treme');
      }
    });
    if (primeiro) {
      primeiro.querySelector('input, textarea').focus();
      return;
    }

    const nome = form.querySelector('[name="nome"]').value.trim();
    const email = form.querySelector('[name="email"]').value.trim();
    const mensagem = form.querySelector('[name="mensagem"]').value.trim();
    const href = linkWhatsApp(`Olá, Rafael! Sou ${nome} (${email}).\n\n${mensagem}`);
    if (!href) {
      // número ainda não configurado: avisa, sem abrir link quebrado
      aviso.hidden = false;
      aviso.classList.remove('is-aceso');
      void aviso.offsetWidth;
      aviso.classList.add('is-aceso');
      aviso.focus({ preventScroll: false });
      return;
    }
    window.open(href, '_blank', 'noopener');
    okLink.href = href;
    okLink.target = '_blank';
    okLink.rel = 'noopener';
    ok.hidden = false;
    ok.focus({ preventScroll: false });
  });
}
