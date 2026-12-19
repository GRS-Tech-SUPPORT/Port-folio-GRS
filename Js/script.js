/* ============================================================
   GRS Tech-SUPPORT — Interactions du portfolio
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Header : ombre au scroll ---------- */
  var header = document.querySelector('.header');
  function majHeader() {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 30);
  }
  window.addEventListener('scroll', majHeader, { passive: true });
  majHeader();

  /* ---------- Menu mobile (burger) ---------- */
  var burger = document.querySelector('.burger');
  var nav = document.querySelector('.nav');
  if (burger && nav) {
    function fermerMenu() {
      nav.classList.remove('ouvert');
      burger.classList.remove('ouvert');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Ouvrir le menu');
    }

    burger.addEventListener('click', function () {
      var ouvert = nav.classList.toggle('ouvert');
      burger.classList.toggle('ouvert', ouvert);
      burger.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      burger.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
    });

    nav.querySelectorAll('a').forEach(function (lien) {
      lien.addEventListener('click', fermerMenu);
    });

    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('ouvert')) return;
      if (!nav.contains(e.target) && !burger.contains(e.target)) fermerMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('ouvert')) {
        fermerMenu();
        burger.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 820 && nav.classList.contains('ouvert')) fermerMenu();
    }, { passive: true });
  }

  /* ---------- Apparition progressive au scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      obs.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- Filtrage de la galerie ---------- */
  var filtres = document.querySelectorAll('.filtre');
  var cartes = document.querySelectorAll('.galerie .carte-real');
  filtres.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filtres.forEach(function (b) {
        b.classList.remove('actif');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('actif');
      btn.setAttribute('aria-pressed', 'true');
      var cat = btn.dataset.filtre;
      cartes.forEach(function (carte) {
        var match = cat === 'tous' || carte.dataset.categorie === cat;
        carte.classList.toggle('cacher', !match);
        if (match) {
          carte.style.animation = 'none';
          void carte.offsetWidth; /* relance l'animation */
          carte.style.animation = '';
        }
      });
    });
  });

  /* ---------- Lightbox (agrandissement des images) ---------- */
  var lightbox = document.querySelector('.lightbox');
  if (lightbox) {
    var lbImg = lightbox.querySelector('img');
    var lbLeg = lightbox.querySelector('.lightbox-legende');
    var lbClose = lightbox.querySelector('.lightbox-close');

    /* Bouton "Voir en plein écran" -> ouvre l'image de la carte */
    document.querySelectorAll('.btn-voir').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lien = btn.closest('.carte-real').querySelector('a[data-lightbox]');
        if (lien) lien.click();
      });
    });

    document.querySelectorAll('[data-lightbox]').forEach(function (el) {
      el.addEventListener('click', function (ev) {
        ev.preventDefault();
        var src = el.getAttribute('href') || el.dataset.lightbox;
        var leg = el.dataset.titre || el.querySelector('img')?.alt || '';
        lbImg.src = src;
        lbImg.alt = leg;
        lbLeg.textContent = leg;
        lightbox.classList.add('ouvert');
        document.body.style.overflow = 'hidden';
        lbClose.focus();
      });
    });

    function fermerLB() {
      lightbox.classList.remove('ouvert');
      lbImg.src = '';
      document.body.style.overflow = '';
    }
    lbClose.addEventListener('click', fermerLB);
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) fermerLB(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lightbox.classList.contains('ouvert')) fermerLB();
    });
  }

  /* ---------- Vidéos : lecture / pause au clic ---------- */
  document.querySelectorAll('.carte-video').forEach(function (carte) {
    var video = carte.querySelector('video');
    if (!video) return;
    video.addEventListener('play', function () { carte.classList.add('en-lecture'); });
    video.addEventListener('pause', function () { carte.classList.remove('en-lecture'); });
    video.addEventListener('ended', function () { carte.classList.remove('en-lecture'); });
  });

  /* ---------- Retour en haut ---------- */
  var retour = document.querySelector('.retour-haut');
  if (retour) {
    window.addEventListener('scroll', function () {
      retour.classList.toggle('visible', window.scrollY > 500);
    }, { passive: true });
    retour.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Lien actif dans la navigation ---------- */
  var page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a[href]').forEach(function (lien) {
    if (lien.getAttribute('href') === page) lien.classList.add('actif');
  });

  /* ---------- Formulaire de contact ---------- */
  var form = document.querySelector('#form-contact');
  if (form) {
    var submitBtn = form.querySelector('#form-submit');
    var submitText = form.querySelector('.texte-bouton');
    var confirmation = form.querySelector('#form-confirmation');
    var status = form.querySelector('#form-status');
    var messageInput = form.querySelector('#message');
    var messageCount = form.querySelector('#message-count');
    var endpoint = form.dataset.formEndpoint || form.getAttribute('action');

    var champs = {
      nom: {
        el: form.querySelector('#nom'),
        message: 'Veuillez saisir votre nom complet.'
      },
      email: {
        el: form.querySelector('#email'),
        message: 'Veuillez saisir une adresse e-mail valide.'
      },
      telephone: {
        el: form.querySelector('#telephone'),
        message: 'Indiquez un e-mail ou un numéro de téléphone pour qu’on puisse vous répondre.'
      },
      service: {
        el: form.querySelector('#service'),
        message: 'Veuillez sélectionner un service.'
      },
      message: {
        el: form.querySelector('#message'),
        message: 'Veuillez décrire votre besoin (10 caractères minimum).'
      }
    };

    function afficherErreur(champ, message) {
      var el = champ.el;
      if (!el) return false;
      var erreur = form.querySelector('#erreur-' + el.id);
      el.classList.add('invalide');
      el.setAttribute('aria-invalid', 'true');
      if (erreur) erreur.textContent = message;
      return false;
    }

    function effacerErreur(champ) {
      var el = champ.el;
      if (!el) return;
      var erreur = form.querySelector('#erreur-' + el.id);
      el.classList.remove('invalide');
      el.removeAttribute('aria-invalid');
      if (erreur) erreur.textContent = '';
    }

    function validerChamp(nom) {
      var champ = champs[nom];
      var el = champ && champ.el;
      if (!el) return true;

      effacerErreur(champ);
      var valeur = el.value.trim();

      if (nom === 'nom' && valeur.length < 2) {
        return afficherErreur(champ, champ.message);
      }
      if (nom === 'email' && valeur) {
        var emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(valeur);
        if (!emailValide) return afficherErreur(champ, champ.message);
      }
      if (nom === 'telephone') {
        var mailSaisi = champs.email.el && champs.email.el.value.trim();
        var chiffres = valeur.replace(/\D/g, '');
        if (!mailSaisi && chiffres.length < 8) return afficherErreur(champ, champ.message);
        if (valeur && chiffres.length < 8) return afficherErreur(champ, 'Numéro de téléphone incomplet.');
      }
      if (nom === 'service' && !valeur) {
        return afficherErreur(champ, champ.message);
      }
      if (nom === 'message' && valeur.length < 10) {
        return afficherErreur(champ, champ.message);
      }
      return true;
    }

    Object.keys(champs).forEach(function (nom) {
      var el = champs[nom].el;
      if (!el) return;
      el.addEventListener('blur', function () {
        if (el.value.trim() !== '') validerChamp(nom);
      });
      el.addEventListener('input', function () {
        if (el.classList.contains('invalide')) validerChamp(nom);
      });
      el.addEventListener('change', function () {
        if (el.classList.contains('invalide')) validerChamp(nom);
      });
    });

    if (messageInput && messageCount) {
      var mettreAJourCompteur = function () {
        messageCount.textContent = messageInput.value.length;
      };
      messageInput.addEventListener('input', mettreAJourCompteur);
      mettreAJourCompteur();
    }

    function afficherStatut(message, type) {
      if (!status) return;
      status.hidden = false;
      status.className = 'form-status ' + type;
      status.textContent = message;
    }

    function setEnvoi(enCours) {
      if (!submitBtn) return;
      submitBtn.disabled = enCours;
      submitBtn.classList.toggle('envoi-en-cours', enCours);
      if (submitText) submitText.textContent = enCours ? 'Envoi en cours…' : 'Envoyer ma demande';
      submitBtn.setAttribute('aria-busy', enCours ? 'true' : 'false');
    }

    var NUMERO_WHATSAPP = '50941720748';

    function lienWhatsApp(texte) {
      return 'https://wa.me/' + NUMERO_WHATSAPP + '?text=' + encodeURIComponent(texte);
    }

    function messageWhatsApp() {
      var d = new FormData(form);
      var lignes = [
        'Bonjour GRS Tech-SUPPORT,',
        '',
        'Nom : ' + (d.get('nom') || '').trim(),
        'Service : ' + (d.get('service') || '')
      ];
      var tel = (d.get('telephone') || '').trim();
      var mail = (d.get('email') || '').trim();
      if (tel) lignes.push('Téléphone : ' + tel);
      if (mail) lignes.push('E-mail : ' + mail);
      lignes.push('', (d.get('message') || '').trim());
      return lignes.join('\n');
    }

    function afficherErreurAvecWhatsApp(texte) {
      if (!status) return;
      status.hidden = false;
      status.className = 'form-status erreur';
      status.textContent = texte + ' ';
      var lien = document.createElement('a');
      lien.href = lienWhatsApp(messageWhatsApp());
      lien.target = '_blank';
      lien.rel = 'noopener';
      lien.textContent = 'Envoyer plutôt par WhatsApp →';
      status.appendChild(lien);
    }

    function validerTout(liste) {
      var ok = true;
      liste.forEach(function (nom) { if (!validerChamp(nom)) ok = false; });
      if (!ok) {
        afficherStatut('Veuillez corriger les champs indiqués avant de continuer.', 'erreur');
        var premierInvalide = form.querySelector('.invalide');
        if (premierInvalide) premierInvalide.focus();
      }
      return ok;
    }

    /* Envoi par WhatsApp : fonctionne toujours, même si l'e-mail échoue. */
    var boutonWhatsApp = form.querySelector('#form-whatsapp');
    if (boutonWhatsApp) {
      boutonWhatsApp.addEventListener('click', function () {
        if (confirmation) confirmation.hidden = true;
        if (status) status.hidden = true;
        effacerErreur(champs.email);
        effacerErreur(champs.telephone);
        if (!validerTout(['nom', 'service', 'message'])) return;
        window.open(lienWhatsApp(messageWhatsApp()), '_blank', 'noopener');
      });
    }

    /* Envoi par e-mail (FormSubmit). */
    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (confirmation) confirmation.hidden = true;
      if (status) status.hidden = true;

      if (!validerTout(Object.keys(champs))) return;

      /* Piège anti-spam : un humain ne voit jamais ce champ caché. */
      var honey = form.querySelector('input[name="_honey"]');
      if (honey && honey.value.trim() !== '') return;

      setEnvoi(true);

      var controleur = ('AbortController' in window) ? new AbortController() : null;
      var minuterie = controleur ? setTimeout(function () { controleur.abort(); }, 20000) : null;

      try {
        var d = new FormData(form);
        var envoi = {
          nom: (d.get('nom') || '').trim(),
          email: (d.get('email') || '').trim(),
          telephone: (d.get('telephone') || '').trim(),
          service: d.get('service') || '',
          message: (d.get('message') || '').trim(),
          page: location.href,
          _honey: d.get('_honey') || ''
        };

        var reponse = await fetch(endpoint, {
          method: 'POST',
          body: JSON.stringify(envoi),
          headers: { 'Content-Type': 'application/json' },
          signal: controleur ? controleur.signal : undefined
        });

        var resultat = {};
        try { resultat = await reponse.json(); } catch (ignore) {}

        if (reponse.status === 429) {
          var tropVite = new Error('rate');
          tropVite.detail = 'trop_de_demandes';
          throw tropVite;
        }
        if (!reponse.ok || resultat.ok !== true) {
          var err = new Error('send_failed');
          err.detail = resultat.erreur || ('HTTP ' + reponse.status);
          throw err;
        }

        form.reset();
        if (messageCount) messageCount.textContent = '0';
        Object.keys(champs).forEach(function (nom) { effacerErreur(champs[nom]); });

        if (status) status.hidden = true;
        if (confirmation) {
          confirmation.hidden = false;
          confirmation.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } catch (erreur) {
        if (window.console) console.warn('Formulaire GRS :', erreur.detail || erreur.message);
        afficherErreurAvecWhatsApp(
          erreur.name === 'AbortError'
            ? 'La connexion est trop lente, l’envoi n’a pas abouti. Vos informations ont été conservées.'
            : erreur.detail === 'trop_de_demandes'
              ? 'Vous avez envoyé plusieurs demandes en peu de temps. Réessayez dans 10 minutes.'
              : 'L’envoi n’a pas fonctionné. Vos informations ont été conservées.'
        );
      } finally {
        if (minuterie) clearTimeout(minuterie);
        setEnvoi(false);
      }
    });
  }
})();

/* ============================================================
   Section « À propos » : terminal, nom animé, inclinaison 3D, particules
   ============================================================ */
(function () {
  'use strict';
  var section = document.querySelector('.eq');
  if (!section) return;

  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pointeurFin = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function quandVisible(el, fn, seuil) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { o.disconnect(); fn(); } });
    }, { threshold: seuil || 0.3 });
    o.observe(el);
  }

  /* ---------- Nom du PDG : lettres qui apparaissent une à une ---------- */
  if (!calme) section.querySelectorAll('[data-split]').forEach(function (nom) {
    var texte = nom.textContent;
    nom.setAttribute('aria-label', texte);
    nom.textContent = '';
    var i = 0;
    texte.split(' ').forEach(function (mot, m) {
      var bloc = document.createElement('span');
      bloc.style.whiteSpace = 'nowrap';
      bloc.setAttribute('aria-hidden', 'true');
      mot.split('').forEach(function (c) {
        var s = document.createElement('span');
        s.className = 'l' + (m > 0 ? ' a' : '');
        s.textContent = c;
        s.style.transitionDelay = (i++ * 45) + 'ms';
        bloc.appendChild(s);
      });
      nom.appendChild(bloc);
      if (m === 0) nom.appendChild(document.createTextNode(' '));
    });
    quandVisible(nom, function () { nom.classList.add('on'); }, 0.5);
  });

  /* ---------- Terminal : les lignes se tapent une à une ---------- */
  var terminal = section.querySelector('.eq-terminal');
  if (terminal && !calme) {
    section.classList.add('eq-js');
    var lignes = terminal.querySelectorAll('.eq-ligne');
    lignes.forEach(function (l) {
      var t = l.querySelector('.eq-tape');
      if (t) t.textContent = '';
    });
    quandVisible(terminal, function () {
      var n = 0;
      (function suivante() {
        if (n >= lignes.length) return;
        var l = lignes[n++];
        l.classList.add('on');
        var cible = l.querySelector('.eq-tape');
        var txt = l.getAttribute('data-txt');
        if (!cible || !txt) { setTimeout(suivante, 250); return; }
        var k = 0;
        (function taper() {
          cible.textContent = txt.slice(0, ++k);
          if (k < txt.length) setTimeout(taper, 16 + Math.random() * 22);
          else setTimeout(suivante, 220);
        })();
      })();
    }, 0.4);
  }

  /* ---------- Inclinaison 3D + reflet qui suit la souris ---------- */
  if (pointeurFin && !calme) {
    section.querySelectorAll('.eq-tilt').forEach(function (carte) {
      var max = parseFloat(carte.getAttribute('data-tilt')) || 10;
      var raf = null;
      carte.addEventListener('pointermove', function (e) {
        var r = carte.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          carte.style.transform = 'rotateY(' + ((x - 0.5) * max * 2).toFixed(2) + 'deg) rotateX(' + ((0.5 - y) * max * 2).toFixed(2) + 'deg)';
        });
      });
      carte.addEventListener('pointerleave', function () {
        if (raf) cancelAnimationFrame(raf);
        carte.style.transform = '';
      });
    });
  }

  /* ---------- Projecteur qui suit la souris sur les cartes du PDG et des DG ---------- */
  if (pointeurFin && !calme) {
    section.querySelectorAll('.eq-pdg, .eq-dg').forEach(function (carte) {
      carte.addEventListener('pointermove', function (e) {
        var r = carte.getBoundingClientRect();
        carte.style.setProperty('--sx', (e.clientX - r.left) + 'px');
        carte.style.setProperty('--sy', (e.clientY - r.top) + 'px');
      });
      carte.addEventListener('pointerleave', function () {
        carte.style.removeProperty('--sx');
        carte.style.removeProperty('--sy');
      });
    });
  }

  /* ---------- Particules reliées en constellation ---------- */
  var canvas = section.querySelector('.eq-particules');
  if (canvas && canvas.getContext && !calme) {
    var ctx = canvas.getContext('2d');
    var pts = [], L = 0, H = 0, actif = false, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var couleurs = ['34,211,238', '37,99,255', '255,122,26', '255,181,71'];

    function dimensionner() {
      L = section.clientWidth; H = section.clientHeight;
      canvas.width = L * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var nb = Math.round(Math.min(90, (L * H) / 26000));
      pts = [];
      for (var i = 0; i < nb; i++) {
        pts.push({
          x: Math.random() * L, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.28, vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 1.6 + 0.6, c: couleurs[i % couleurs.length]
        });
      }
    }

    function dessiner() {
      if (!actif) return;
      ctx.clearRect(0, 0, L, H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > L) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
          if (d < 16000) {
            ctx.strokeStyle = 'rgba(' + p.c + ',' + (0.16 * (1 - d / 16000)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(' + p.c + ',.8)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
      requestAnimationFrame(dessiner);
    }

    dimensionner();
    var delai;
    window.addEventListener('resize', function () {
      clearTimeout(delai);
      delai = setTimeout(function () { if (section.clientWidth !== L) dimensionner(); }, 200);
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var avant = actif;
          actif = e.isIntersecting;
          if (actif && !avant) requestAnimationFrame(dessiner);
        });
      }).observe(section);
    } else { actif = true; requestAnimationFrame(dessiner); }
  }
})();
