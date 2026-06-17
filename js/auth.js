(function () {
  'use strict';

  async function checkAuth() {
    try {
      const res = await fetch('/api/auth/moi');
      const user = res.ok ? await res.json() : null;
      window.currentUser = user;
      updateNavbar(user);
      window.dispatchEvent(new CustomEvent('authReady', { detail: user }));
    } catch {
      window.currentUser = null;
      window.dispatchEvent(new CustomEvent('authReady', { detail: null }));
    }
  }

  function updateNavbar(user) {
    // Met à jour le lien profil selon l'état de connexion
    document.querySelectorAll('a[href="page_profil.html"]').forEach(link => {
      link.href = user ? 'page_profil.html' : 'page_connexion.html';
      link.title = user ? (user.prenom || user.email) : 'Se connecter';
    });

    // Ajoute le lien admin dans la navbar si admin
    if (user && user.role === 'admin') {
      const navIcons = document.querySelector('.navbar-icons');
      if (navIcons && !document.getElementById('admin-nav-link')) {
        const a = document.createElement('a');
        a.href = '/page_admin.html';
        a.className = 'nav-icon';
        a.id = 'admin-nav-link';
        a.title = 'Administration';
        a.innerHTML = '<i class="fa-solid fa-shield-halved" style="color:white;font-size:1.1rem"></i>';
        navIcons.insertBefore(a, navIcons.firstChild);
      }
    }
  }

  window.elytechLogout = async function () {
    await fetch('/api/auth/deconnexion', { method: 'POST' });
    window.location.href = '/page_connexion.html';
  };

  document.addEventListener('DOMContentLoaded', checkAuth);
})();
