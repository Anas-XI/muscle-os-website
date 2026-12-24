/**
 * Header, phone bar and menu for the older dark tool pages.
 * Fills <nav class="mos-nav"> and adds the bottom bar and the slide-out menu.
 */

(function () {
  'use strict';

  var TOOL_CATALOG = [
    {
      "category": "Free calculators",
      "items": [
        {
          "id": "tdee_macro_calculator",
          "name": "How much should I eat?",
          "desc": "Your daily calories, protein, carbs and fat",
          "badge": "Free",
          "file": "tdee_macro_calculator.html",
          "context": "Calories"
        },
        {
          "id": "volume_set_calculator",
          "name": "How many sets should I do?",
          "desc": "Hard sets a week for each muscle",
          "badge": "Free",
          "file": "volume_set_calculator.html",
          "context": "Weekly sets"
        },
        {
          "id": "rpe_load_calculator",
          "name": "What weight goes on the bar?",
          "desc": "Your next weight, and a workout log",
          "badge": "Free",
          "file": "rpe_load_calculator.html",
          "context": "Weights"
        },
        {
          "id": "split_selector_quiz",
          "name": "Which split fits my week?",
          "desc": "Five short questions",
          "badge": "Free",
          "file": "split_selector_quiz.html",
          "context": "Split quiz"
        }
      ]
    },
    {
      "category": "Muscle OS app",
      "items": [
        {
          "id": "muscle_os_app",
          "name": "Training and food together",
          "desc": "Workouts, food and calories in one app",
          "badge": "App",
          "file": "muscle_os_app.html",
          "context": "The app"
        },
        {
          "id": "training_tool",
          "name": "The training tool",
          "desc": "Log sets and get your next weight",
          "badge": "App",
          "file": "training_tool.html",
          "context": "Training tool"
        },
        {
          "id": "tdee_adaptive_engine",
          "name": "The calorie tool",
          "desc": "A calorie target that follows your weight",
          "badge": "App",
          "file": "tdee_adaptive_engine.html",
          "context": "Calorie tool"
        }
      ]
    }
  ];

  function resolvePaths() {
    var rawPath = window.location.pathname.replace(/\\/g, '/');
    var inTools = rawPath.indexOf('/tools/') !== -1 || (rawPath.indexOf('tools/') !== -1 && !rawPath.endsWith('/tools/'));
    var inBundle = rawPath.indexOf('bundle') !== -1;
    var toolsPrefix = inTools ? '' : (inBundle ? '../tools/' : 'tools/');
    var homePrefix = (inTools || inBundle) ? '../' : './';
    return {
      tools: toolsPrefix,
      home: homePrefix,
      currentFile: rawPath.substring(rawPath.lastIndexOf('/') + 1) || 'index.html'
    };
  }

  function detectCurrentTool(currentFile) {
    for (var c = 0; c < TOOL_CATALOG.length; c++) {
      var cat = TOOL_CATALOG[c];
      for (var i = 0; i < cat.items.length; i++) {
        if (cat.items[i].file === currentFile) {
          return cat.items[i];
        }
      }
    }
    return null;
  }

  function buildNavHTML(paths, currentTool) {
    var currentBadgeText = currentTool ? currentTool.context : 'Tools';
    var isToolsIndex = paths.currentFile === 'index.html' || paths.currentFile === '';

    // Switcher items HTML
    var switcherHTML = '';
    for (var c = 0; c < TOOL_CATALOG.length; c++) {
      var cat = TOOL_CATALOG[c];
      switcherHTML += '<div class="mos-menu-sec-title">' + cat.category + '</div>';
      switcherHTML += '<div class="mos-menu-grid">';
      for (var i = 0; i < cat.items.length; i++) {
        var item = cat.items[i];
        var isCurr = currentTool && currentTool.id === item.id;
        var href = paths.tools + item.file;
        switcherHTML += '<a href="' + href + '" class="mos-menu-item' + (isCurr ? ' is-current" aria-current="page' : '') + '">' +
          '<div class="mos-item-info">' +
            '<div class="mos-item-header">' +
              '<span class="mos-item-name">' + item.name + '</span>' +
              '<span class="mos-item-badge ' + (isCurr ? 'mos-badge-active' : (item.badge === 'App' ? 'mos-badge-flagship' : '')) + '">' +
                (isCurr ? 'You are here' : item.badge) +
              '</span>' +
            '</div>' +
            '<div class="mos-item-desc">' + item.desc + '</div>' +
          '</div>' +
        '</a>';
      }
      switcherHTML += '</div>';
    }

    // Top Header HTML
    var headerHTML =
      '<div class="mos-nav-inner">' +
        '<div class="mos-nav-left">' +
          '<a href="' + paths.home + 'index.html" class="mos-brand">' +
            'Anas Mo\'men' +
          '</a>' +
          '<span class="mos-context-badge">' + currentBadgeText + '</span>' +
          '<div class="mos-switcher-wrap">' +
            '<button class="mos-switcher-btn" id="mosSwitcherBtn" aria-expanded="false" aria-controls="mosSwitcherMenu">' +
              '<span>All tools</span>' +
            '</button>' +
            '<div class="mos-switcher-menu" id="mosSwitcherMenu">' +
              switcherHTML +
              '<div class="mos-menu-footer">' +
                '<a href="' + paths.tools + 'index.html" class="mos-menu-hub-link">See all free tools</a>' +
                '<a href="' + paths.home + 'portal.html" class="mos-menu-hub-link">Log in</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mos-nav-right">' +
          '<div class="mos-nav-links">' +
            '<a href="' + paths.home + 'index.html">Home</a>' +
            '<a href="' + paths.home + 'app.html">App</a>' +
            '<a href="' + paths.tools + 'index.html"' + (isToolsIndex ? ' class="active"' : '') + '>Free tools</a>' +
            '<a href="' + paths.home + 'guides/">Guides</a>' +
            '<a href="' + paths.home + 'books/">Books</a>' +
            '<a href="' + paths.home + 'index.html#coaching">Coaching</a>' +
            '<a href="' + paths.home + 'portal.html">Log in</a>' +
          '</div>' +
          '<button class="mos-hamburger-btn" id="mosHamburgerBtn" aria-haspopup="dialog">Menu</button>' +
        '</div>' +
      '</div>';

    // Mobile Bottom Dock HTML
    var isTrain = currentTool && currentTool.id === 'training_tool';
    var isTdee = currentTool && currentTool.id === 'tdee_adaptive_engine';
    var isApp = currentTool && currentTool.id === 'muscle_os_app';
    var isRpe = currentTool && currentTool.id === 'rpe_load_calculator';

    var bottomDockHTML =
      '<nav class="mos-bottom-dock" id="mosBottomDock" aria-label="Tools">' +
        '<a href="' + paths.tools + 'muscle_os_app.html" class="mos-dock-item' + (isApp ? ' active' : '') + '">' +
          '<span class="mos-dock-label">App</span>' +
        '</a>' +
        '<a href="' + paths.tools + 'training_tool.html" class="mos-dock-item' + (isTrain ? ' active' : '') + '">' +
          '<span class="mos-dock-label">Training</span>' +
        '</a>' +
        '<a href="' + paths.tools + 'tdee_adaptive_engine.html" class="mos-dock-item' + (isTdee ? ' active' : '') + '">' +
          '<span class="mos-dock-label">Calories</span>' +
        '</a>' +
        '<a href="' + paths.tools + 'rpe_load_calculator.html" class="mos-dock-item' + (isRpe ? ' active' : '') + '">' +
          '<span class="mos-dock-label">Weights</span>' +
        '</a>' +
        '<button class="mos-dock-item" id="mosDockMenuBtn" aria-haspopup="dialog">' +
          '<span class="mos-dock-label">Menu</span>' +
        '</button>' +
      '</nav>';

    // Slide-out menu HTML
    var drawerLinksHTML = '';
    for (var dc = 0; dc < TOOL_CATALOG.length; dc++) {
      var dcat = TOOL_CATALOG[dc];
      drawerLinksHTML += '<div class="mos-drawer-sec">' +
        '<div class="mos-drawer-sec-lbl">' + dcat.category + '</div>';
      for (var di = 0; di < dcat.items.length; di++) {
        var ditem = dcat.items[di];
        var dCurr = currentTool && currentTool.id === ditem.id;
        drawerLinksHTML += '<a href="' + paths.tools + ditem.file + '" class="mos-drawer-link' + (dCurr ? ' active' : '') + '">' +
          '<span>' + ditem.name + '</span>' +
        '</a>';
      }
      drawerLinksHTML += '</div>';
    }

    drawerLinksHTML += '<div class="mos-drawer-sec">' +
      '<div class="mos-drawer-sec-lbl">More</div>' +
      '<a href="' + paths.home + 'app.html" class="mos-drawer-link"><span>Muscle OS app</span></a>' +
      '<a href="' + paths.tools + 'index.html" class="mos-drawer-link' + (isToolsIndex ? ' active' : '') + '"><span>All free tools</span></a>' +
      '<a href="' + paths.home + 'guides/" class="mos-drawer-link"><span>Free guides</span></a>' +
      '<a href="' + paths.home + 'books/" class="mos-drawer-link"><span>Books</span></a>' +
      '<a href="' + paths.home + 'index.html#coaching" class="mos-drawer-link"><span>Coaching</span></a>' +
      '<a href="' + paths.home + 'portal.html" class="mos-drawer-link"><span>Log in</span></a>' +
    '</div>';

    var drawerHTML =
      '<div class="mos-drawer-scrim" id="mosDrawerScrim"></div>' +
      '<div class="mos-drawer" id="mosDrawer" role="dialog" aria-modal="true" aria-label="Menu">' +
        '<div class="mos-drawer-header">' +
          '<span class="mos-drawer-title">Menu</span>' +
          '<button class="mos-drawer-close" id="mosDrawerCloseBtn">Close</button>' +
        '</div>' +
        '<div class="mos-drawer-body">' +
          drawerLinksHTML +
        '</div>' +
      '</div>';

    return {
      headerHTML: headerHTML,
      bottomDockHTML: bottomDockHTML,
      drawerHTML: drawerHTML
    };
  }

  function initNav() {
    if (window.self !== window.top) return;
    var paths = resolvePaths();
    var currentTool = detectCurrentTool(paths.currentFile);

    var isHubApp = document.querySelector('.hub-header');
    var navContainer = document.querySelector('.mos-nav');
    var rendered = buildNavHTML(paths, currentTool);

    if (!isHubApp) {
      if (!navContainer) {
        navContainer = document.createElement('nav');
        navContainer.className = 'mos-nav';
        document.body.insertBefore(navContainer, document.body.firstChild);
      }
      navContainer.innerHTML = rendered.headerHTML;

      if (!document.getElementById('mosBottomDock')) {
        var dockWrap = document.createElement('div');
        dockWrap.innerHTML = rendered.bottomDockHTML + rendered.drawerHTML;
        while (dockWrap.firstChild) {
          document.body.appendChild(dockWrap.firstChild);
        }
      }
      document.body.classList.add('has-mos-dock');
    } else {
      // Hub App PWA: Inject slide-over drawer so "All Tools" can be accessed smoothly
      if (!document.getElementById('mosDrawer')) {
        var drawerWrap = document.createElement('div');
        drawerWrap.innerHTML = rendered.drawerHTML;
        while (drawerWrap.firstChild) {
          document.body.appendChild(drawerWrap.firstChild);
        }
      }
    }

    // ── Interaction Wiring ──
    var switcherBtn = document.getElementById('mosSwitcherBtn');
    var switcherMenu = document.getElementById('mosSwitcherMenu');
    var hamburgerBtn = document.getElementById('mosHamburgerBtn');
    var dockMenuBtn = document.getElementById('mosDockMenuBtn');
    var drawer = document.getElementById('mosDrawer');
    var drawerScrim = document.getElementById('mosDrawerScrim');
    var drawerCloseBtn = document.getElementById('mosDrawerCloseBtn');

    var opener = null;

    function closeSwitcher() {
      if (switcherBtn) {
        switcherBtn.classList.remove('active');
        switcherBtn.setAttribute('aria-expanded', 'false');
      }
      if (switcherMenu) switcherMenu.classList.remove('open');
    }

    function toggleSwitcher(e) {
      if (e) e.stopPropagation();
      if (!switcherMenu) return;
      var isOpen = switcherMenu.classList.contains('open');
      if (isOpen) {
        closeSwitcher();
      } else {
        switcherMenu.classList.add('open');
        if (switcherBtn) {
          switcherBtn.classList.add('active');
          switcherBtn.setAttribute('aria-expanded', 'true');
        }
      }
    }

    function openDrawer() {
      closeSwitcher();
      if (drawer) drawer.classList.add('open');
      if (drawerScrim) drawerScrim.classList.add('open');
      opener = document.activeElement;
      if (drawerCloseBtn) drawerCloseBtn.focus();
      document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
      if (opener && drawer && drawer.classList.contains('open')) opener.focus();
      opener = null;
      if (drawer) drawer.classList.remove('open');
      if (drawerScrim) drawerScrim.classList.remove('open');
      document.body.style.overflow = '';
    }

    // Expose global methods for other controllers (e.g. Hub App)
    window.openMosDrawer = openDrawer;
    window.closeMosDrawer = closeDrawer;

    if (switcherBtn) {
      switcherBtn.addEventListener('click', toggleSwitcher);
    }

    if (hamburgerBtn) {
      hamburgerBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openDrawer();
      });
    }

    if (dockMenuBtn) {
      dockMenuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openDrawer();
      });
    }

    if (drawerCloseBtn) {
      drawerCloseBtn.addEventListener('click', closeDrawer);
    }

    if (drawerScrim) {
      drawerScrim.addEventListener('click', closeDrawer);
    }

    // Dismiss on outside click
    document.addEventListener('click', function (e) {
      if (switcherMenu && !switcherMenu.contains(e.target) && (!switcherBtn || !switcherBtn.contains(e.target))) {
        closeSwitcher();
      }
    });

    // Dismiss on ESC key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeSwitcher();
        closeDrawer();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }
})();
