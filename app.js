(function () {
  "use strict";

  var CONTENT = window.APP_CONTENT;

  // 순수 메모리 상태 (어디에도 저장하거나 전송하지 않음)
  var state = {
    screen: "start", // "start" | "corridor" | "room" | "certificate" | "certExample" | "gallery" | "missionHub" | "stickers"
    activeValueIndex: 0,
    roomStep: "description", // "comic" | "description" | "mission" | "promises" | "badge"
    comicPanelIndex: 0,
    comicTimerId: null,
    galleryValueIndex: null,
    galleryPanelIndex: 0,
    missionHubValueIndex: null,
    stickerTab: "nametag", // "nametag" | "sheet"
    stickerMessage: "",
    checkedByValue: {}, // { [valueId]: [boolean, boolean, boolean] }
    missionSelectedByValue: {}, // { [valueId]: number | null }
    missionStateByValue: {}, // { [valueId]: { pickedIds: string[], wrongItemId: string | null, showHint: boolean, completed: boolean } }
    missionHubStateByValue: {}, // '미션 모아보기' 전용 연습 상태 (배지·진행에 영향 없음)
    earnedBadges: {}, // { [valueId]: boolean }
    studentName: "",
    signatureDataUrl: "",
    hasSignature: false,
    certMessage: ""
  };

  var comicAudio = typeof Audio !== "undefined" ? new Audio() : null;

  function stopComicAudio() {
    if (!comicAudio) return;
    try {
      comicAudio.pause();
      comicAudio.currentTime = 0;
    } catch (e) {}
  }

  function playComicVoice(audioUrl) {
    if (!comicAudio) return;
    stopComicAudio();
    if (!audioUrl) return;
    try {
      comicAudio.src = audioUrl;
      var p = comicAudio.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {});
      }
    } catch (e) {}
  }

  function clearComicTimer() {
    if (state.comicTimerId !== null) {
      clearTimeout(state.comicTimerId);
      state.comicTimerId = null;
    }
    stopComicAudio();
  }

  function createEmptyMissionState() {
    return {
      pickedIds: [],
      wrongItemId: null,
      showHint: false,
      completed: false
    };
  }

  CONTENT.values.forEach(function (v) {
    state.checkedByValue[v.id] = [false, false, false];
    state.missionSelectedByValue[v.id] = null;
    state.missionStateByValue[v.id] = createEmptyMissionState();
    state.missionHubStateByValue[v.id] = createEmptyMissionState();
    state.earnedBadges[v.id] = false;
  });

  var bgSceneEl = document.getElementById("bg-scene");
  var topBarEl = document.getElementById("top-bar");
  var stageEl = document.getElementById("stage");

  function renderBackground() {
    if (!bgSceneEl) return;
    if (CONTENT.backgroundImage) {
      bgSceneEl.style.backgroundImage = 'url("' + CONTENT.backgroundImage + '")';
    }
    var isVivid = state.screen === "start" || state.screen === "corridor";
    bgSceneEl.className = "bg-scene " + (isVivid ? "bg-scene--vivid" : "bg-scene--soft");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getEarnedCount() {
    return CONTENT.values.filter(function (v) {
      return Boolean(state.earnedBadges[v.id]);
    }).length;
  }

  function isComicReady(value) {
    if (!value.comic) return false;
    var hasPanels = Array.isArray(value.comic.panels) && value.comic.panels.some(Boolean);
    return Boolean(value.comic.enabled || value.comic.imageUrl || hasPanels);
  }

  function isMissionReady(value) {
    if (!value.mission) return false;
    var hasChoices = Array.isArray(value.mission.choices) && value.mission.choices.length > 0;
    var hasItems = Array.isArray(value.mission.items) && value.mission.items.length > 0;
    return Boolean(value.mission.enabled || value.mission.imageUrl || hasChoices || hasItems);
  }

  function getActiveRoomSteps(value) {
    var steps = [];
    if (isComicReady(value)) steps.push("comic");
    steps.push("description");
    if (isMissionReady(value)) steps.push("mission");
    steps.push("promises");
    steps.push("badge");
    return steps;
  }

  function getKoreanToday() {
    var now = new Date();
    return (
      now.getFullYear() +
      "년 " +
      (now.getMonth() + 1) +
      "월 " +
      now.getDate() +
      "일"
    );
  }

  function getPromiseText(promise) {
    return typeof promise === "string" ? promise : (promise && promise.text) || "";
  }

  function getPromiseSource(promise) {
    return typeof promise === "object" && promise && promise.source ? promise.source : "";
  }

  function renderAiCredit(isAiGenerated, hasMedia, customText) {
    if (!isAiGenerated || !hasMedia) return "";
    return '<p class="ai-credit">' + escapeHtml(customText || CONTENT.aiCreditText) + "</p>";
  }

  function renderEmblem(className) {
    var emblem = CONTENT.emblem || { label: "교표", imageUrl: "", isAiGenerated: false };
    var hasImage = Boolean(emblem.imageUrl);
    var inner = hasImage
      ? '<img src="' + escapeHtml(emblem.imageUrl) + '" alt="' + escapeHtml(emblem.label) + '" />'
      : '<span class="placeholder-slot__name">' + escapeHtml(emblem.label) + "</span>";

    return (
      '<div class="emblem-wrap">' +
      '<div class="' +
      className +
      (hasImage ? "" : " placeholder-slot") +
      '">' +
      inner +
      "</div>" +
      renderAiCredit(emblem.isAiGenerated, hasImage) +
      "</div>"
    );
  }

  function renderTopBar() {
    if (state.screen === "start") {
      topBarEl.className = "top-bar top-bar--hidden";
      topBarEl.innerHTML = "";
      return;
    }

    topBarEl.className = "top-bar";
    var earnedCount = getEarnedCount();
    var leftBtnLabel =
      state.screen === "corridor" ||
      state.screen === "stickers" ||
      state.screen === "certExample"
        ? "처음 화면"
        : state.screen === "gallery"
        ? state.galleryValueIndex !== null
          ? "만화 목록"
          : "처음 화면"
        : state.screen === "missionHub"
        ? state.missionHubValueIndex !== null
          ? "미션 목록"
          : "처음 화면"
        : "비밀 기지 복도";
    var leftBtnAction =
      state.screen === "corridor" ||
      state.screen === "stickers" ||
      state.screen === "certExample"
        ? "go-start"
        : state.screen === "gallery"
        ? state.galleryValueIndex !== null
          ? "gallery-list"
          : "go-start"
        : state.screen === "missionHub"
        ? state.missionHubValueIndex !== null
          ? "mission-hub-list"
          : "go-start"
        : "go-corridor";

    var slotsHtml = CONTENT.values
      .map(function (v) {
        var earned = Boolean(state.earnedBadges[v.id]);
        var hasBadgeImg = Boolean(v.badge && v.badge.imageUrl);
        var thumbInner = hasBadgeImg
          ? '<img src="' + escapeHtml(v.badge.imageUrl) + '" alt="' + escapeHtml(v.badge.name) + '" />'
          : "<span>" + escapeHtml(v.name.slice(0, 2)) + "</span>";

        return (
          '<div class="tray-slot tray-slot--' +
          escapeHtml(v.theme) +
          " " +
          (earned ? "tray-slot--earned" : "tray-slot--locked") +
          '" title="' +
          escapeHtml(v.badge.name) +
          (earned ? " (획득 완료)" : " (잠김)") +
          '">' +
          '<div class="tray-slot-thumb">' +
          thumbInner +
          "</div>" +
          '<span class="tray-slot-name">' +
          escapeHtml(v.badge.name) +
          "</span>" +
          "</div>"
        );
      })
      .join("");

    topBarEl.innerHTML =
      '<div class="top-nav-group">' +
      '<button type="button" class="clay-icon-btn" data-action="' +
      leftBtnAction +
      '">← ' +
      escapeHtml(leftBtnLabel) +
      "</button>" +
      "</div>" +
      '<div class="badge-tray" aria-label="모은 배지 보관함">' +
      '<span class="tray-label">열쇠 배지 ' +
      earnedCount +
      " / " +
      CONTENT.values.length +
      "</span>" +
      '<div class="tray-slots">' +
      slotsHtml +
      "</div>" +
      "</div>";
  }

  function renderStartScreen() {
    var creditText = CONTENT.backgroundAiCredit || "배경 그림: 생성형 AI로 제작";

    stageEl.innerHTML =
      '<section class="start-scene screen-enter">' +
      '<div class="guideline-banner">' +
      escapeHtml(CONTENT.guidelineNotice) +
      "</div>" +
      '<div class="start-glass-card">' +
      renderEmblem("emblem-box") +
      '<p class="school-name">' +
      escapeHtml(CONTENT.schoolName) +
      "</p>" +
      '<h1 class="main-title">' +
      escapeHtml(CONTENT.pledgeTitle) +
      "</h1>" +
      '<p class="main-subtitle">' +
      escapeHtml(CONTENT.appSubtitle) +
      "</p>" +
      "</div>" +
      '<div class="start-doors-spacer" aria-hidden="true"></div>' +
      '<div class="start-bottom-group">' +
      '<div class="start-cta-row">' +
      '<button type="button" class="clay-btn" data-action="go-corridor">비밀 기지 탐험 시작</button>' +
      '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-gallery">만화 모아보기</button>' +
      '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-mission-hub">미션 모아보기</button>' +
      '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-stickers">스티커 인쇄</button>' +
      '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-cert-example">다짐서 예시 보기</button>' +
      "</div>" +
      '<p class="start-bg-credit">' +
      escapeHtml(creditText) +
      "</p>" +
      "</div>" +
      "</section>";
  }

  function renderCorridorScreen() {
    var earnedCount = getEarnedCount();
    var allEarned = earnedCount === CONTENT.values.length;

    var cardsHtml = CONTENT.values
      .map(function (v, idx) {
        var earned = Boolean(state.earnedBadges[v.id]);
        var hasBadgeImg = Boolean(v.badge && v.badge.imageUrl);
        var pos = v.mapPos || { x: 18 + idx * 16, y: idx % 2 === 0 ? 64 : 40 };
        var badgeInner = hasBadgeImg
          ? '<img src="' + escapeHtml(v.badge.imageUrl) + '" alt="' + escapeHtml(v.badge.name) + '" />'
          : '<span class="placeholder-slot__name">' + escapeHtml(v.badge.name) + "</span>";

        return (
          '<button type="button" class="door-card door-card--' +
          escapeHtml(v.theme) +
          '" data-action="enter-door" data-index="' +
          idx +
          '" style="left:' +
          pos.x +
          "%;top:" +
          pos.y +
          '%;">' +
          '<div class="door-badge-col">' +
          '<div class="door-badge-preview ' +
          (hasBadgeImg ? "" : "placeholder-slot ") +
          (earned ? "door-badge-preview--earned" : "door-badge-preview--locked") +
          '">' +
          badgeInner +
          "</div>" +
          (hasBadgeImg && v.badge.isAiGenerated
            ? '<span class="badge-ai-mini">' +
              escapeHtml(CONTENT.badgeAiCredit || "배지 그림: 생성형 AI로 제작") +
              "</span>"
            : "") +
          "</div>" +
          '<div class="door-card__meta">' +
          '<span class="door-order">' +
          v.order +
          "번째 문</span>" +
          '<span class="door-name">' +
          escapeHtml(v.name) +
          "</span>" +
          '<span class="door-status">' +
          (earned ? "열림 · 완료" : "잠김 · 열기") +
          "</span>" +
          "</div>" +
          "</button>"
        );
      })
      .join("");

    stageEl.innerHTML =
      '<section class="corridor-scene screen-enter">' +
      '<div class="corridor-glass-header">' +
      '<h1 class="corridor-title">비밀 기지 탐험 지도</h1>' +
      '<p class="corridor-desc">길을 따라 5개의 문을 차례로 열어 열쇠 배지를 모아 보세요.</p>' +
      "</div>" +
      '<div class="corridor-doors-zone">' +
      '<div class="map-anchor-layer">' +
      cardsHtml +
      "</div>" +
      "</div>" +
      '<div class="corridor-glass-footer">' +
      '<span class="corridor-progress-text">' +
      (allEarned
        ? "열쇠 배지 5개를 모두 모았어요! 다짐서 상장을 열어 보세요."
        : "지금까지 모은 열쇠 배지: " + earnedCount + " / " + CONTENT.values.length) +
      "</span>" +
      '<button type="button" class="clay-btn clay-btn--sm" data-action="go-certificate" ' +
      (allEarned ? "" : "disabled") +
      ">다짐서 상장 열기</button>" +
      "</div>" +
      "</section>";
  }

  function renderStepTrack(value, currentStep) {
    var allSteps = [
      { id: "comic", label: "만화", ready: isComicReady(value) },
      { id: "description", label: "설명", ready: true },
      { id: "mission", label: "미션", ready: isMissionReady(value) },
      { id: "promises", label: "약속", ready: true },
      { id: "badge", label: "배지", ready: true }
    ];

    var currentOrder = allSteps.findIndex(function (s) {
      return s.id === currentStep;
    });

    return (
      '<div class="step-track" aria-label="진행 순서">' +
      allSteps
        .map(function (step, idx) {
          var cls = "step-node";
          if (!step.ready) {
            cls += " step-node--empty";
          } else if (step.id === currentStep) {
            cls += " step-node--active";
          } else if (idx < currentOrder) {
            cls += " step-node--done";
          }
          return '<span class="' + cls + '">' + escapeHtml(step.label) + "</span>";
        })
        .join("") +
      "</div>"
    );
  }

  function renderRoomScreen() {
    var value = CONTENT.values[state.activeValueIndex];
    var steps = getActiveRoomSteps(value);
    if (steps.indexOf(state.roomStep) === -1) {
      state.roomStep = steps[0];
    }

    var stepIndex = steps.indexOf(state.roomStep);
    var bodyHtml = "";
    var footerHtml = "";

    if (state.roomStep === "comic") {
      bodyHtml = renderComicViewerHtml(value, state.comicPanelIndex);

      footerHtml =
        '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="room-prev">복도로 나가기</button>' +
        '<span class="room-helper-text">만화가 끝나면 설명 화면으로 자동 이동해요.</span>';
    } else if (state.roomStep === "description") {
      bodyHtml =
        '<h2 class="step-heading">' +
        escapeHtml(value.name) +
        " 알아보기</h2>" +
        '<div class="description-card description-card--' +
        escapeHtml(value.theme) +
        '">' +
        '<p class="description-text">' +
        escapeHtml(value.description) +
        "</p>" +
        "</div>";

      var nextAfterDescLabel = isMissionReady(value) ? "미션 하러 가기" : "약속 체크하기";
      footerHtml =
        '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="room-prev">' +
        (stepIndex === 0 ? "복도로 나가기" : "이전") +
        "</button>" +
        '<span class="room-helper-text">핵심 가치의 뜻을 읽고 다음으로 이동해요.</span>' +
        '<button type="button" class="clay-btn clay-btn--sm" data-action="room-next">' +
        escapeHtml(nextAfterDescLabel) +
        "</button>";
    } else if (state.roomStep === "mission") {
      var mission = value.mission;
      if (isInteractiveMission(mission)) {
        var mState = state.missionStateByValue[value.id] || createEmptyMissionState();
        bodyHtml = renderInteractiveMissionHtml(value, mState, { isPractice: false });

        var missionFooterGuide = mState.completed
          ? "잘했어요! 위의 '약속 보러 가기'를 눌러 다음으로 넘어가요."
          : getMissionFooterIdleGuide(mission);
        footerHtml =
          '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="room-prev">이전</button>' +
          '<span class="room-helper-text">' +
          escapeHtml(missionFooterGuide) +
          "</span>";
      } else {
        var hasMissionImg = Boolean(mission.imageUrl);
        var hasMissionAudio = Boolean(mission.audioUrl);
        var selectedIdx = state.missionSelectedByValue[value.id];

        var choicesHtml = (mission.choices || [])
          .map(function (choice, cIdx) {
            var isSelected = selectedIdx === cIdx;
            return (
              '<button type="button" class="mission-choice ' +
              (isSelected ? "mission-choice--selected" : "") +
              '" data-action="pick-mission" data-choice="' +
              cIdx +
              '">' +
              escapeHtml(choice.text) +
              "</button>"
            );
          })
          .join("");

        var feedbackText =
          selectedIdx !== null && mission.choices && mission.choices[selectedIdx]
            ? mission.choices[selectedIdx].feedback || "좋아요! 다음 약속으로 넘어가요."
            : "";

        bodyHtml =
          '<h2 class="step-heading">' +
          escapeHtml(value.name) +
          " 상황 미션</h2>" +
          '<div class="mission-box">' +
          (hasMissionImg
            ? '<div><img class="comic-single-img" src="' +
              escapeHtml(mission.imageUrl) +
              '" alt="상황 미션 그림" />' +
              renderAiCredit(mission.isAiGenerated, true) +
              "</div>"
            : "") +
          (hasMissionAudio
            ? '<div><audio controls src="' +
              escapeHtml(mission.audioUrl) +
              '"></audio>' +
              renderAiCredit(mission.isAiGenerated, true) +
              "</div>"
            : "") +
          '<p class="description-text">' +
          escapeHtml(mission.prompt) +
          "</p>" +
          '<div class="mission-choices">' +
          choicesHtml +
          "</div>" +
          (feedbackText
            ? '<p class="room-helper-text" style="margin-top:12px;">' +
              escapeHtml(feedbackText) +
              "</p>"
            : "") +
          "</div>";

        footerHtml =
          '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="room-prev">이전</button>' +
          '<span class="room-helper-text">상황에 알맞은 생각을 골라 보세요.</span>' +
          '<button type="button" class="clay-btn clay-btn--sm" data-action="room-next">다음</button>';
      }
    } else if (state.roomStep === "promises") {
      var checks = state.checkedByValue[value.id];
      var checkedCount = checks.filter(Boolean).length;
      var allChecked = checkedCount === value.promises.length;

      var listHtml = value.promises
        .map(function (promiseItem, pIdx) {
          var isChecked = Boolean(checks[pIdx]);
          var pText = getPromiseText(promiseItem);
          var pSource = getPromiseSource(promiseItem);
          return (
            '<button type="button" class="promise-item ' +
            (isChecked ? "promise-item--checked" : "") +
            '" data-action="toggle-promise" data-promise="' +
            pIdx +
            '" aria-pressed="' +
            isChecked +
            '">' +
            '<span class="promise-check-box">' +
            (isChecked ? "✓" : "") +
            "</span>" +
            '<div class="promise-body">' +
            '<span class="promise-text">' +
            escapeHtml(pText) +
            "</span>" +
            (pSource
              ? '<span class="promise-source">' + escapeHtml(pSource) + "</span>"
              : "") +
            "</div>" +
            "</button>"
          );
        })
        .join("");

      bodyHtml =
        '<h2 class="step-heading">' +
        escapeHtml(value.name) +
        " 약속 3가지 체크하기</h2>" +
        '<div class="promise-list">' +
        listHtml +
        "</div>";

      footerHtml =
        '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="room-prev">이전</button>' +
        '<span class="room-helper-text">약속 ' +
        value.promises.length +
        "개 중 " +
        checkedCount +
        "개 완료</span>" +
        '<button type="button" class="clay-btn clay-btn--sm" data-action="earn-badge" ' +
        (allChecked ? "" : "disabled") +
        ">문 열고 배지 받기</button>";
    } else if (state.roomStep === "badge") {
      var hasBadgeImg = Boolean(value.badge && value.badge.imageUrl);
      var allEarnedNow = getEarnedCount() === CONTENT.values.length;

      var confettiColors = ["#f97592", "#52b6f7", "#38cfa0", "#f6b93b", "#917cf8"];
      var confettiHtml = Array.from({ length: 14 })
        .map(function (_, i) {
          var left = 12 + ((i * 6.2) % 76);
          var top = 46 + ((i % 3) * 10);
          var tx = (i % 2 === 0 ? 1 : -1) * (25 + (i % 4) * 18);
          var color = confettiColors[i % confettiColors.length];
          return (
            '<span class="confetti-piece" style="left:' +
            left +
            "%;top:" +
            top +
            "%;background:" +
            color +
            ";--tx:" +
            tx +
            'px;"></span>'
          );
        })
        .join("");

      var badgeSlotInner = hasBadgeImg
        ? '<img src="' + escapeHtml(value.badge.imageUrl) + '" alt="' + escapeHtml(value.badge.name) + '" />'
        : '<span class="placeholder-slot__name">' + escapeHtml(value.badge.name) + "</span>";

      bodyHtml =
        '<div class="reward-stage">' +
        '<div class="confetti-layer" aria-hidden="true">' +
        confettiHtml +
        "</div>" +
        '<div class="lock-celebrate">자물쇠가 딸깍 열렸어요!</div>' +
        '<div class="reward-badge-frame reward-badge-frame--' +
        escapeHtml(value.theme) +
        '">' +
        '<div class="reward-badge-slot ' +
        (hasBadgeImg ? "" : "placeholder-slot") +
        '">' +
        badgeSlotInner +
        "</div>" +
        "</div>" +
        renderAiCredit(
          value.badge.isAiGenerated,
          hasBadgeImg,
          CONTENT.badgeAiCredit || "배지 그림: 생성형 AI로 제작"
        ) +
        '<h2 class="step-heading">' +
        escapeHtml(value.badge.name) +
        " 획득!</h2>" +
        "</div>";

      footerHtml =
        '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-corridor">비밀 기지 복도</button>' +
        '<span class="room-helper-text">모은 배지: ' +
        getEarnedCount() +
        " / " +
        CONTENT.values.length +
        "</span>" +
        (allEarnedNow
          ? '<button type="button" class="clay-btn clay-btn--sm" data-action="go-certificate">다짐서 상장 열기</button>'
          : '<button type="button" class="clay-btn clay-btn--sm" data-action="next-unearned-door">다음 비밀 문으로</button>');
    }

    var roomStyle = getRoomThemeStyle(value);

    stageEl.innerHTML =
      '<section class="clay-panel clay-panel--themed screen-enter" style="' +
      roomStyle +
      '">' +
      '<div class="room-header">' +
      '<div class="room-title-group">' +
      '<span class="room-color-dot room-color-dot--' +
      escapeHtml(value.theme) +
      '"></span>' +
      '<h1 class="room-title">' +
      escapeHtml(value.doorName) +
      "</h1>" +
      "</div>" +
      renderStepTrack(value, state.roomStep) +
      "</div>" +
      '<div class="room-body">' +
      bodyHtml +
      "</div>" +
      '<div class="room-footer">' +
      footerHtml +
      "</div>" +
      "</section>";
  }

  function renderCertificateScreen(options) {
    var isExample = Boolean(options && options.isExample);
    var todayText = getKoreanToday();
    var hasAnyAiBadge = CONTENT.values.some(function (v) {
      return Boolean(v.badge && v.badge.imageUrl && v.badge.isAiGenerated);
    });

    var badgesHtml = CONTENT.values
      .map(function (v) {
        var hasBadgeImg = Boolean(v.badge && v.badge.imageUrl);
        var thumbInner = hasBadgeImg
          ? '<img src="' + escapeHtml(v.badge.imageUrl) + '" alt="' + escapeHtml(v.badge.name) + '" />'
          : '<span class="placeholder-slot__name">' + escapeHtml(v.badge.name.replace(" 배지", "")) + "</span>";

        return (
          '<div class="cert-badge-card cert-badge-card--' +
          escapeHtml(v.theme) +
          '">' +
          '<div class="cert-badge-thumb ' +
          (hasBadgeImg ? "" : "placeholder-slot") +
          '">' +
          thumbInner +
          "</div>" +
          '<span class="cert-badge-name">' +
          escapeHtml(v.badge.name) +
          "</span>" +
          "</div>"
        );
      })
      .join("");

    var promisesColsHtml = CONTENT.values
      .map(function (v) {
        var itemsHtml = v.promises
          .map(function (p, i) {
            return (
              '<li class="cert-promise-li">' +
              (i + 1) +
              ". " +
              escapeHtml(getPromiseText(p)) +
              "</li>"
            );
          })
          .join("");

        return (
          '<div class="cert-value-col">' +
          '<h3 class="cert-value-title cert-value-title--' +
          escapeHtml(v.theme) +
          '">' +
          escapeHtml(v.name) +
          "</h3>" +
          '<ul class="cert-promise-ul">' +
          itemsHtml +
          "</ul>" +
          "</div>"
        );
      })
      .join("");

    var displayedName = isExample ? "3학년 2반 김하늘" : state.studentName;
    var footerActionsHtml = isExample
      ? '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-start">처음 화면으로</button>' +
        '<span id="cert-hint" class="cert-hint">완성 예시예요! 비밀 기지 5개의 문을 모두 열면 나만의 다짐서를 저장할 수 있어요.</span>' +
        '<button type="button" class="clay-btn clay-btn--sm" data-action="go-corridor">비밀 기지 탐험 시작</button>'
      : '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-corridor">복도로 돌아가기</button>' +
        '<span id="cert-hint" class="cert-hint">' +
        escapeHtml(state.certMessage || "이름을 적고 서명을 그린 뒤 PNG로 내려받으세요.") +
        "</span>" +
        '<button type="button" class="clay-btn clay-btn--sm" data-action="download-png">PNG로 내려받기</button>';

    stageEl.innerHTML =
      '<section class="clay-panel clay-panel--wide cert-panel screen-enter">' +
      '<div class="cert-sheet">' +
      '<div class="cert-head">' +
      '<div class="cert-school-wrap">' +
      renderEmblem("cert-emblem") +
      '<div class="cert-title-box">' +
      "<h2>" +
      escapeHtml(CONTENT.schoolName) +
      " " +
      escapeHtml(CONTENT.pledgeTitle) +
      " 다짐서" +
      (isExample ? '<span class="cert-example-pill">완성 예시</span>' : "") +
      "</h2>" +
      "<p>비밀 기지 5개의 문을 모두 열었어요</p>" +
      "</div>" +
      "</div>" +
      '<div class="cert-date">' +
      escapeHtml(todayText) +
      "</div>" +
      "</div>" +
      '<div class="cert-badges-row">' +
      badgesHtml +
      "</div>" +
      (hasAnyAiBadge
        ? '<p class="cert-badges-credit">' +
          escapeHtml(CONTENT.badgeAiCredit || "배지 그림: 생성형 AI로 제작") +
          "</p>"
        : "") +
      '<div class="cert-promises-grid">' +
      promisesColsHtml +
      "</div>" +
      '<div class="cert-sign-row">' +
      '<div class="cert-statement-box">' +
      escapeHtml(CONTENT.pledgeStatement) +
      "</div>" +
      '<div class="cert-input-box">' +
      '<label class="cert-field-label" for="student-name-input">다짐하는 학생 이름</label>' +
      '<input id="student-name-input" class="cert-name-input" type="text" maxlength="20" placeholder="이름을 적어요" value="' +
      escapeHtml(displayedName) +
      '"' +
      (isExample ? " readonly" : "") +
      " />" +
      "</div>" +
      '<div class="cert-sign-box">' +
      '<div class="cert-sign-header">' +
      '<span class="cert-field-label">손글씨 서명</span>' +
      (isExample
        ? ""
        : '<button type="button" class="sign-clear-btn" data-action="clear-sign">지우기</button>') +
      "</div>" +
      '<canvas id="sign-canvas" class="sign-canvas" width="360" height="84"></canvas>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="cert-actions">' +
      footerActionsHtml +
      "</div>" +
      "</section>";

    if (isExample) {
      drawExampleSignaturePad();
    } else {
      setupSignaturePad();
    }
  }

  function drawExampleSignaturePad() {
    var canvas = document.getElementById("sign-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#25223a";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // '김하늘' 손글씨 느낌 예시 서명 획
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.quadraticCurveTo(88, 22, 102, 26);
    ctx.quadraticCurveTo(96, 42, 70, 52);
    ctx.moveTo(116, 20);
    ctx.lineTo(114, 54);
    ctx.moveTo(76, 62);
    ctx.lineTo(114, 62);
    ctx.lineTo(114, 72);
    ctx.lineTo(78, 72);
    ctx.closePath();

    ctx.moveTo(156, 22);
    ctx.lineTo(174, 24);
    ctx.moveTo(148, 34);
    ctx.lineTo(182, 34);
    ctx.moveTo(165, 42);
    ctx.arc(164, 52, 11, -Math.PI / 2, Math.PI * 1.45);
    ctx.moveTo(194, 20);
    ctx.lineTo(194, 68);
    ctx.moveTo(194, 44);
    ctx.lineTo(208, 44);

    ctx.moveTo(228, 26);
    ctx.lineTo(264, 26);
    ctx.lineTo(230, 42);
    ctx.lineTo(266, 42);
    ctx.moveTo(222, 50);
    ctx.lineTo(274, 50);
    ctx.moveTo(234, 58);
    ctx.lineTo(262, 58);
    ctx.lineTo(234, 66);
    ctx.lineTo(266, 66);
    ctx.quadraticCurveTo(286, 64, 304, 56);
    ctx.stroke();
  }

  function setupSignaturePad() {
    var canvas = document.getElementById("sign-canvas");
    var nameInput = document.getElementById("student-name-input");
    if (!canvas) return;

    if (nameInput) {
      nameInput.addEventListener("input", function (e) {
        state.studentName = e.target.value;
      });
    }

    var ctx = canvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#25223a";

    if (state.signatureDataUrl) {
      var prevImg = new Image();
      prevImg.onload = function () {
        ctx.drawImage(prevImg, 0, 0, canvas.width, canvas.height);
      };
      prevImg.src = state.signatureDataUrl;
    }

    var drawing = false;

    function getPos(ev) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
        y: ((ev.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    canvas.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      canvas.setPointerCapture(ev.pointerId);
      var p = getPos(ev);
      drawing = true;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 0.1, p.y + 0.1);
      ctx.stroke();
      state.hasSignature = true;
    });

    canvas.addEventListener("pointermove", function (ev) {
      if (!drawing) return;
      ev.preventDefault();
      var p = getPos(ev);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });

    function finishStroke() {
      if (!drawing) return;
      drawing = false;
      state.signatureDataUrl = canvas.toDataURL("image/png");
    }

    canvas.addEventListener("pointerup", finishStroke);
    canvas.addEventListener("pointercancel", finishStroke);
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    var chars = Array.from(String(text || ""));
    var line = "";
    var curY = y;

    for (var i = 0; i < chars.length; i++) {
      var testLine = line + chars[i];
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        ctx.fillText(line, x, curY);
        line = chars[i];
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
    }
    return curY;
  }

  function loadOptionalImage(src) {
    return new Promise(function (resolve) {
      if (!src) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  }

  function downloadCertificatePng() {
    var trimmedName = state.studentName.trim();
    if (!trimmedName) {
      state.certMessage = "먼저 학생 이름을 적어 주세요!";
      var hintEl = document.getElementById("cert-hint");
      if (hintEl) hintEl.textContent = state.certMessage;
      var inputEl = document.getElementById("student-name-input");
      if (inputEl) inputEl.focus();
      return;
    }

    if (!state.hasSignature) {
      state.certMessage = "오른쪽 서명 칸에 손글씨 서명을 그려 주세요!";
      var hintSignEl = document.getElementById("cert-hint");
      if (hintSignEl) hintSignEl.textContent = state.certMessage;
      return;
    }

    var themeColors = {
      yellow: { bg: "#fff2c2", ink: "#6f4500" },
      sky: { bg: "#d7efff", ink: "#0c476b" },
      mint: { bg: "#ccf6e4", ink: "#09523b" },
      coral: { bg: "#ffd7e1", ink: "#7f1433" },
      lavender: { bg: "#e5dcff", ink: "#3c227a" }
    };

    var emblemUrl = CONTENT.emblem && CONTENT.emblem.imageUrl ? CONTENT.emblem.imageUrl : "";
    var imagePromises = [
      loadOptionalImage(emblemUrl),
      loadOptionalImage(state.signatureDataUrl)
    ].concat(
      CONTENT.values.map(function (v) {
        return loadOptionalImage(v.badge && v.badge.imageUrl ? v.badge.imageUrl : "");
      })
    );

    var fontsReady =
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

    Promise.all([fontsReady, Promise.all(imagePromises)]).then(function (results) {
      var imgs = results[1];
      var emblemImg = imgs[0];
      var signImg = imgs[1];
      var badgeImgs = imgs.slice(2);

      var canvas = document.createElement("canvas");
      canvas.width = 1600;
      canvas.height = 1120;
      var ctx = canvas.getContext("2d");

      // 배경 그라데이션
      var bgGrad = ctx.createLinearGradient(0, 0, 1600, 1120);
      bgGrad.addColorStop(0, "#f5efff");
      bgGrad.addColorStop(0.5, "#eef5ff");
      bgGrad.addColorStop(1, "#fff3f8");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1600, 1120);

      // 상장 외곽 점토 프레임
      ctx.save();
      ctx.shadowColor = "rgba(103, 87, 226, 0.2)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      drawRoundedRect(ctx, 44, 44, 1512, 1032, 44);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();

      drawRoundedRect(ctx, 44, 44, 1512, 1032, 44);
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#c6befc";
      ctx.stroke();

      // 상단: 교표 + 학교명 + 제목 + 날짜
      if (emblemImg) {
        ctx.drawImage(emblemImg, 84, 80, 92, 92);
      } else {
        drawRoundedRect(ctx, 84, 80, 92, 92, 24);
        ctx.fillStyle = "#e6e8ef";
        ctx.fill();
        ctx.strokeStyle = "#bcc1cf";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "#4b5063";
        ctx.font = 'bold 22px "Jua", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          (CONTENT.emblem && CONTENT.emblem.label) || "교표",
          130,
          126
        );
      }

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#25223a";
      ctx.font = 'bold 42px "Jua", "Pretendard", sans-serif';
      ctx.fillText(CONTENT.schoolName + " " + CONTENT.pledgeTitle + " 다짐서", 198, 124);

      ctx.fillStyle = "#6757e2";
      ctx.font = 'bold 22px "Pretendard", sans-serif';
      ctx.fillText("비밀 기지 5개의 문을 모두 열고 완성한 약속 다짐서", 198, 160);

      ctx.textAlign = "right";
      ctx.fillStyle = "#54506d";
      ctx.font = 'bold 26px "Jua", "Pretendard", sans-serif';
      ctx.fillText(getKoreanToday(), 1514, 134);

      // 배지 5개 가로 줄
      var badgeStartX = 84;
      var badgeGap = 18;
      var badgeW = (1432 - badgeGap * 4) / 5;
      CONTENT.values.forEach(function (v, idx) {
        var bx = badgeStartX + idx * (badgeW + badgeGap);
        var by = 194;
        var tc = themeColors[v.theme];

        drawRoundedRect(ctx, bx, by, badgeW, 84, 22);
        ctx.fillStyle = tc.bg;
        ctx.fill();

        var bImg = badgeImgs[idx];
        if (bImg) {
          ctx.drawImage(bImg, bx + 12, by + 10, 64, 64);
        } else {
          drawRoundedRect(ctx, bx + 14, by + 12, 60, 60, 16);
          ctx.fillStyle = "#e6e8ef";
          ctx.fill();
          ctx.strokeStyle = "#bcc1cf";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "#4b5063";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = 'bold 16px "Jua", sans-serif';
          ctx.fillText(v.name.slice(0, 2), bx + 44, by + 42);
        }

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = tc.ink;
        ctx.font = 'bold 22px "Jua", sans-serif';
        ctx.fillText(v.badge.name, bx + 86, by + 42);
      });

      // 배지 줄 아래 작은 회색 안내
      ctx.textAlign = "right";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#7d8296";
      ctx.font = '600 14px "Pretendard", sans-serif';
      ctx.fillText(CONTENT.badgeAiCredit || "배지 그림: 생성형 AI로 제작", 1514, 298);

      // 5대 가치별 약속 15개 가로 5열 카드 (출처 없이)
      var colStartX = 84;
      var colGap = 18;
      var colW = (1432 - colGap * 4) / 5;
      var colY = 312;
      var colH = 512;

      CONTENT.values.forEach(function (v, idx) {
        var cx = colStartX + idx * (colW + colGap);
        var tc = themeColors[v.theme];

        drawRoundedRect(ctx, cx, colY, colW, colH, 26);
        ctx.fillStyle = "#f9f9fd";
        ctx.fill();
        ctx.strokeStyle = "#e3e0f6";
        ctx.lineWidth = 2;
        ctx.stroke();

        drawRoundedRect(ctx, cx + 14, colY + 14, colW - 28, 46, 14);
        ctx.fillStyle = tc.bg;
        ctx.fill();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = tc.ink;
        ctx.font = 'bold 24px "Jua", sans-serif';
        ctx.fillText(v.name, cx + colW / 2, colY + 37);

        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#25223a";
        ctx.font = '600 17px "Pretendard", sans-serif';

        var textY = colY + 90;
        v.promises.forEach(function (promise, pIdx) {
          textY = drawWrappedText(
            ctx,
            pIdx + 1 + ". " + getPromiseText(promise),
            cx + 16,
            textY,
            colW - 32,
            24
          );
          textY += 12;
        });
      });

      // 하단: 다짐 문구 + 이름 + 서명
      drawRoundedRect(ctx, 84, 848, 560, 148, 24);
      ctx.fillStyle = "#efeaff";
      ctx.fill();
      ctx.fillStyle = "#3e3292";
      ctx.font = 'bold 21px "Pretendard", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      drawWrappedText(ctx, CONTENT.pledgeStatement, 108, 892, 512, 31);

      drawRoundedRect(ctx, 666, 848, 360, 148, 24);
      ctx.fillStyle = "#f8f9fc";
      ctx.fill();
      ctx.strokeStyle = "#dcd8f6";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#54506d";
      ctx.font = 'bold 18px "Jua", sans-serif';
      ctx.fillText("다짐하는 학생 이름", 690, 886);
      ctx.fillStyle = "#25223a";
      ctx.font = 'bold 34px "Jua", sans-serif';
      ctx.fillText(trimmedName, 690, 948);

      drawRoundedRect(ctx, 1048, 848, 468, 148, 24);
      ctx.fillStyle = "#f8f9fc";
      ctx.fill();
      ctx.strokeStyle = "#dcd8f6";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#54506d";
      ctx.font = 'bold 18px "Jua", sans-serif';
      ctx.fillText("서명", 1072, 886);

      if (signImg) {
        ctx.drawImage(signImg, 1076, 894, 412, 92);
      }

      // 하단 출처 한 줄
      ctx.textAlign = "center";
      ctx.fillStyle = "#7b7794";
      ctx.font = '500 16px "Pretendard", sans-serif';
      ctx.fillText(CONTENT.guidelineNotice, 800, 1042);

      var link = document.createElement("a");
      link.download = CONTENT.schoolName + "_AI에듀테크_활용약속_다짐서.png";
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      state.certMessage = "다짐서 PNG 파일을 내려받았어요!";
      var hintDoneEl = document.getElementById("cert-hint");
      if (hintDoneEl) hintDoneEl.textContent = state.certMessage;
    });
  }

  function drawImageContain(ctx, img, x, y, w, h) {
    if (!img || !img.width || !img.height) return;
    var scale = Math.min(w / img.width, h / img.height);
    var dw = img.width * scale;
    var dh = img.height * scale;
    var dx = x + (w - dw) / 2;
    var dy = y + (h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function renderStickersScreen() {
    var activeTab = state.stickerTab === "sheet" ? "sheet" : "nametag";
    var emblem = CONTENT.emblem || { label: "교표", imageUrl: "" };
    var emblemHtml = emblem.imageUrl
      ? '<img src="' + escapeHtml(emblem.imageUrl) + '" alt="' + escapeHtml(emblem.label) + '" />'
      : '<span>' + escapeHtml(emblem.label) + "</span>";

    var nametagBadgesHtml = CONTENT.values
      .map(function (v) {
        return (
          '<div class="nametag-badge-item">' +
          '<img class="nametag-badge-img" src="' +
          escapeHtml(v.badge.imageUrl) +
          '" alt="' +
          escapeHtml(v.badge.name) +
          '" />' +
          '<span class="nametag-badge-label">' +
          escapeHtml(v.name) +
          "</span>" +
          "</div>"
        );
      })
      .join("");

    var checksheetCellsHtml = "";
    for (var row = 0; row < 6; row++) {
      for (var col = 0; col < CONTENT.values.length; col++) {
        var val = CONTENT.values[col];
        checksheetCellsHtml +=
          '<div class="checksheet-cell">' +
          '<img src="' +
          escapeHtml(val.badge.imageUrl) +
          '" alt="' +
          escapeHtml(val.badge.name) +
          '" />' +
          "</div>";
      }
    }

    var badgeCredit = CONTENT.badgeAiCredit || "배지 그림: 생성형 AI로 제작";

    stageEl.innerHTML =
      '<section class="clay-panel clay-panel--wide clay-panel--stickers sticker-panel screen-enter">' +
      '<div class="sticker-header-bar">' +
      '<div class="gallery-header">' +
      '<h1 class="gallery-title">인쇄용 스티커 2종</h1>' +
      "</div>" +
      '<div class="sticker-tabs" role="tablist" aria-label="스티커 종류 선택">' +
      '<button type="button" role="tab" aria-selected="' +
      (activeTab === "nametag" ? "true" : "false") +
      '" class="sticker-tab ' +
      (activeTab === "nametag" ? "sticker-tab--active" : "") +
      '" data-action="switch-sticker-tab" data-tab="nametag">1. 디벗 부착용 이름표</button>' +
      '<button type="button" role="tab" aria-selected="' +
      (activeTab === "sheet" ? "true" : "false") +
      '" class="sticker-tab ' +
      (activeTab === "sheet" ? "sticker-tab--active" : "") +
      '" data-action="switch-sticker-tab" data-tab="sheet">2. 실천 점검용 스티커</button>' +
      "</div>" +
      "</div>" +
      '<div class="sticker-preview-stage">' +
      '<div class="sticker-sheet sticker-sheet--nametag ' +
      (activeTab === "nametag" ? "" : "sticker-sheet--hidden") +
      '">' +
      '<div class="nametag-sticker">' +
      '<div class="nametag-top-row">' +
      '<div class="nametag-brand">' +
      '<div class="nametag-emblem">' +
      emblemHtml +
      "</div>" +
      '<div class="nametag-titles">' +
      '<span class="nametag-school">' +
      escapeHtml(CONTENT.schoolName) +
      "</span>" +
      '<span class="nametag-pledge">' +
      escapeHtml(CONTENT.pledgeTitle) +
      "</span>" +
      "</div>" +
      "</div>" +
      '<div class="nametag-blanks">__학년 __반 __번 이름______</div>' +
      "</div>" +
      '<div class="nametag-badges-row">' +
      nametagBadgesHtml +
      "</div>" +
      '<p class="nametag-credit">' +
      escapeHtml(badgeCredit) +
      "</p>" +
      "</div>" +
      "</div>" +
      '<div class="sticker-sheet sticker-sheet--sheet ' +
      (activeTab === "sheet" ? "" : "sticker-sheet--hidden") +
      '">' +
      '<div class="checksheet-a4">' +
      '<div class="checksheet-grid">' +
      checksheetCellsHtml +
      "</div>" +
      '<p class="checksheet-credit">' +
      escapeHtml(badgeCredit) +
      "</p>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="room-footer">' +
      '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-start">처음 화면으로</button>' +
      '<span id="sticker-hint" class="room-helper-text">' +
      escapeHtml(
        state.stickerMessage ||
          "인쇄 버튼을 누르면 스티커 2종이 A4 용지에 맞게 인쇄돼요."
      ) +
      "</span>" +
      '<div class="sticker-action-group">' +
      '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="print-stickers">인쇄</button>' +
      '<button type="button" class="clay-btn clay-btn--sm" data-action="download-stickers-png">PNG로 저장</button>' +
      "</div>" +
      "</div>" +
      "</section>";
  }

  function triggerCanvasPngDownload(canvas, filename) {
    var link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function downloadStickersPng() {
    var emblemUrl = CONTENT.emblem && CONTENT.emblem.imageUrl ? CONTENT.emblem.imageUrl : "";
    var imagePromises = [loadOptionalImage(emblemUrl)].concat(
      CONTENT.values.map(function (v) {
        return loadOptionalImage(v.badge && v.badge.imageUrl ? v.badge.imageUrl : "");
      })
    );
    var fontsReady =
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

    Promise.all([fontsReady, Promise.all(imagePromises)]).then(function (results) {
      var imgs = results[1];
      var emblemImg = imgs[0];
      var badgeImgs = imgs.slice(1);
      var badgeCredit = CONTENT.badgeAiCredit || "배지 그림: 생성형 AI로 제작";

      // 1. 디벗 부착용 이름표 PNG (1600 x 620)
      var c1 = document.createElement("canvas");
      c1.width = 1600;
      c1.height = 620;
      var ctx1 = c1.getContext("2d");

      ctx1.fillStyle = "#ffffff";
      ctx1.fillRect(0, 0, c1.width, c1.height);

      drawRoundedRect(ctx1, 24, 24, 1552, 572, 42);
      ctx1.fillStyle = "#ffffff";
      ctx1.fill();
      ctx1.save();
      ctx1.setLineDash([14, 10]);
      ctx1.lineWidth = 5;
      ctx1.strokeStyle = "#bcc1cf";
      ctx1.stroke();
      ctx1.restore();

      // 위 줄: 교표 + 학교명 + 약속 이름 + 빈칸
      if (emblemImg) {
        drawImageContain(ctx1, emblemImg, 72, 64, 104, 104);
      }
      ctx1.textAlign = "left";
      ctx1.textBaseline = "alphabetic";
      ctx1.fillStyle = "#6757e2";
      ctx1.font = 'bold 30px "Jua", "Pretendard", sans-serif';
      ctx1.fillText(CONTENT.schoolName, 196, 104);

      ctx1.fillStyle = "#25223a";
      ctx1.font = 'bold 46px "Jua", "Pretendard", sans-serif';
      ctx1.fillText(CONTENT.pledgeTitle, 196, 158);

      drawRoundedRect(ctx1, 888, 72, 636, 92, 26);
      ctx1.fillStyle = "#f5f6fb";
      ctx1.fill();
      ctx1.lineWidth = 4;
      ctx1.strokeStyle = "#e6e8ef";
      ctx1.stroke();

      ctx1.textAlign = "center";
      ctx1.textBaseline = "middle";
      ctx1.fillStyle = "#25223a";
      ctx1.font = 'bold 38px "Jua", "Pretendard", sans-serif';
      ctx1.fillText("__학년 __반 __번 이름______", 1206, 118);

      // 아래 줄: 연한 회색 바탕 띠 + 배지 5개 + 가치 이름
      drawRoundedRect(ctx1, 72, 206, 1456, 316, 32);
      ctx1.fillStyle = "#e9ecf3";
      ctx1.fill();

      var colW1 = 1400 / 5;
      var startX1 = 100;
      CONTENT.values.forEach(function (v, idx) {
        var cx = startX1 + idx * colW1 + colW1 / 2;
        var bImg = badgeImgs[idx];
        if (bImg) {
          drawImageContain(ctx1, bImg, cx - 98, 226, 196, 196);
        }
        ctx1.textAlign = "center";
        ctx1.textBaseline = "alphabetic";
        ctx1.fillStyle = "#25223a";
        ctx1.font = 'bold 34px "Jua", "Pretendard", sans-serif';
        ctx1.fillText(v.name, cx, 488);
      });

      ctx1.textAlign = "right";
      ctx1.textBaseline = "alphabetic";
      ctx1.fillStyle = "#7d8296";
      ctx1.font = '600 18px "Pretendard", sans-serif';
      ctx1.fillText(badgeCredit, 1528, 562);

      // 2. 실천 점검용 스티커 A4 시트 PNG (1240 x 1754)
      var c2 = document.createElement("canvas");
      c2.width = 1240;
      c2.height = 1754;
      var ctx2 = c2.getContext("2d");

      ctx2.fillStyle = "#e6e9f0";
      ctx2.fillRect(0, 0, c2.width, c2.height);

      ctx2.strokeStyle = "#cfd4e2";
      ctx2.lineWidth = 6;
      ctx2.strokeRect(3, 3, c2.width - 6, c2.height - 6);

      var padX = 56;
      var padTop = 52;
      var gridW = c2.width - padX * 2;
      var gridH = c2.height - padTop - 92;
      var cellW = gridW / 5;
      var cellH = gridH / 6;

      for (var r = 0; r < 6; r++) {
        for (var col = 0; col < CONTENT.values.length; col++) {
          var bImg2 = badgeImgs[col];
          if (bImg2) {
            var bx = padX + col * cellW;
            var by = padTop + r * cellH;
            drawImageContain(ctx2, bImg2, bx + 12, by + 12, cellW - 24, cellH - 24);
          }
        }
      }

      ctx2.textAlign = "center";
      ctx2.textBaseline = "alphabetic";
      ctx2.fillStyle = "#6b7085";
      ctx2.font = '600 22px "Pretendard", sans-serif';
      ctx2.fillText(badgeCredit, c2.width / 2, c2.height - 36);

      triggerCanvasPngDownload(
        c1,
        CONTENT.schoolName + "_디벗_부착용_이름표_스티커.png"
      );
      setTimeout(function () {
        triggerCanvasPngDownload(
          c2,
          CONTENT.schoolName + "_실천_점검용_스티커_시트.png"
        );
      }, 220);

      state.stickerMessage = "스티커 2종 PNG 파일을 각각 내려받았어요!";
      var hintEl = document.getElementById("sticker-hint");
      if (hintEl) hintEl.textContent = state.stickerMessage;
    });
  }

  function getRoomThemeStyle(value) {
    var btnInkByTheme = {
      yellow: "#4A2D00",
      sky: "#FFFFFF",
      mint: "#FFFFFF",
      coral: "#FFFFFF",
      lavender: "#FFFFFF"
    };
    return (
      "--room-key:" +
      (value.keyColor || "#988bf8") +
      ";--room-accent:" +
      (value.accentColor || "#7565ec") +
      ";--room-ink:" +
      (value.inkColor || "#25223a") +
      ";--room-soft:" +
      (value.softBg || "#efeaff") +
      ";--room-btn-ink:" +
      (btnInkByTheme[value.theme] || "#FFFFFF") +
      ";"
    );
  }

  function renderComicViewerHtml(value, panelIndex) {
    var comic = value.comic || {};
    var panels = Array.isArray(comic.panels)
      ? comic.panels.filter(Boolean)
      : [];
    var hasSingleImg = Boolean(comic.imageUrl);
    var panelCount = panels.length;
    var activePanelIdx =
      panelCount > 0 ? Math.min(panelIndex || 0, panelCount - 1) : 0;
    var activePanel = panelCount > 0 ? panels[activePanelIdx] : null;
    var panelImgUrl = activePanel
      ? typeof activePanel === "string"
        ? activePanel
        : activePanel.imageUrl
      : comic.imageUrl;
    var speaker =
      activePanel && typeof activePanel === "object" ? activePanel.speaker : "";
    var line =
      activePanel && typeof activePanel === "object" ? activePanel.line : "";
    var bubblePos =
      activePanel && typeof activePanel === "object" && activePanel.bubblePos
        ? activePanel.bubblePos
        : "top-left-narrow";
    var tailPos =
      activePanel && typeof activePanel === "object" && activePanel.tail
        ? activePanel.tail
        : "right-down";
    var startPct = panelCount > 0 ? (activePanelIdx / panelCount) * 100 : 0;

    var bubbleHtml = line
      ? '<div class="comic-bubble comic-bubble--' +
        escapeHtml(bubblePos) +
        " comic-bubble--tail-" +
        escapeHtml(tailPos) +
        '">' +
        (speaker
          ? '<span class="comic-bubble-speaker">' + escapeHtml(speaker) + "</span>"
          : "") +
        '<span class="comic-bubble-line">“' +
        escapeHtml(line) +
        '”</span>' +
        "</div>"
      : "";

    return panelImgUrl || hasSingleImg
      ? '<div class="comic-stage">' +
        '<div class="comic-frame">' +
        '<img src="' +
        escapeHtml(panelImgUrl) +
        '" alt="' +
        escapeHtml(value.name) +
        ' 만화 장면" />' +
        bubbleHtml +
        "</div>" +
        renderAiCredit(
          comic.isAiGenerated,
          true,
          CONTENT.comicAiCredit || "그림·목소리: 생성형 AI로 제작"
        ) +
        '<div class="comic-progress-wrap" aria-label="만화 진행 바">' +
        '<div class="comic-progress-track">' +
        '<div id="comic-progress-fill" class="comic-progress-fill" style="width:' +
        startPct +
        '%;"></div>' +
        "</div>" +
        "</div>" +
        "</div>"
      : "";
  }

  function renderGalleryScreen() {
    if (state.galleryValueIndex !== null) {
      var value = CONTENT.values[state.galleryValueIndex];
      stageEl.innerHTML =
        '<section class="clay-panel clay-panel--themed screen-enter" style="' +
        getRoomThemeStyle(value) +
        '">' +
        '<div class="room-header">' +
        '<div class="room-title-group">' +
        '<span class="room-color-dot room-color-dot--' +
        escapeHtml(value.theme) +
        '"></span>' +
        '<h1 class="room-title">' +
        escapeHtml(value.name) +
        " 4컷 만화</h1>" +
        "</div>" +
        "</div>" +
        '<div class="room-body">' +
        renderComicViewerHtml(value, state.galleryPanelIndex) +
        "</div>" +
        '<div class="room-footer">' +
        '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="gallery-list">다른 만화 고르기</button>' +
        '<span class="room-helper-text">만화가 끝나면 만화 목록으로 돌아가요.</span>' +
        "</div>" +
        "</section>";
      return;
    }

    var cardsHtml = CONTENT.values
      .map(function (v, idx) {
        var firstPanel =
          v.comic && Array.isArray(v.comic.panels) && v.comic.panels[0];
        var thumbUrl = firstPanel
          ? typeof firstPanel === "string"
            ? firstPanel
            : firstPanel.imageUrl
          : v.comic && v.comic.imageUrl;

        return (
          '<button type="button" class="gallery-card gallery-card--' +
          escapeHtml(v.theme) +
          '" data-action="play-gallery-comic" data-index="' +
          idx +
          '">' +
          '<div class="gallery-thumb">' +
          (thumbUrl
            ? '<img src="' + escapeHtml(thumbUrl) + '" alt="' + escapeHtml(v.name) + ' 만화 미리보기" />'
            : "") +
          "</div>" +
          '<div class="gallery-card-meta">' +
          '<span class="gallery-card-order">' +
          v.order +
          "번째 이야기</span>" +
          '<span class="gallery-card-name">' +
          escapeHtml(v.name) +
          "</span>" +
          '<span class="gallery-card-play">만화 보기 ▶</span>' +
          "</div>" +
          "</button>"
        );
      })
      .join("");

    stageEl.innerHTML =
      '<section class="clay-panel clay-panel--wide screen-enter">' +
      '<div class="gallery-header">' +
      '<h1 class="gallery-title">만화 모아보기</h1>' +
      '<p class="gallery-desc">다섯 가지 핵심 가치 만화를 골라 바로 감상할 수 있어요. 배지 진행에는 영향을 주지 않아요.</p>' +
      "</div>" +
      '<div class="gallery-grid">' +
      cardsHtml +
      "</div>" +
      '<div class="room-footer">' +
      '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-start">처음 화면으로</button>' +
      '<span class="ai-credit" style="margin:0;">' +
      escapeHtml(CONTENT.comicAiCredit || "그림·목소리: 생성형 AI로 제작") +
      "</span>" +
      "</div>" +
      "</section>";
  }

  function isInteractiveMission(mission) {
    return Boolean(
      mission &&
        ["order", "dismiss", "transform", "mask", "stamp"].indexOf(mission.type) !== -1 &&
        Array.isArray(mission.items)
    );
  }

  function getMissionTargetCount(mission) {
    if (!mission || !Array.isArray(mission.items)) return 0;
    if (mission.type === "order") return mission.items.length;
    if (mission.type === "dismiss") {
      return mission.items.filter(function (it) {
        return Boolean(it.shouldDismiss);
      }).length;
    }
    if (mission.type === "transform") {
      return mission.items.filter(function (it) {
        return Boolean(it.needsFix);
      }).length;
    }
    if (mission.type === "mask") {
      return mission.items.filter(function (it) {
        return Boolean(it.isPrivate);
      }).length;
    }
    if (mission.type === "stamp") {
      return mission.items.filter(function (it) {
        return Boolean(it.needsSource);
      }).length;
    }
    return 0;
  }

  function getMissionIdleResultText(mission) {
    if (!mission) return "";
    if (mission.type === "order") return "위 디벗 화면에서 1번부터 차례대로 카드를 눌러 보세요.";
    if (mission.type === "dismiss") return "공부와 상관없는 알림만 오른쪽 ✕ 버튼을 눌러 닫아 보세요.";
    if (mission.type === "transform") return "친구를 속상하게 하는 말풍선을 눌러 따뜻한 말로 바꾸어 보세요.";
    if (mission.type === "mask") return "질문을 보내기 전에 개인정보 조각만 눌러 가려 보세요.";
    if (mission.type === "stamp") return "다른 곳에서 가져온 자료 카드만 눌러 출처 스티커를 붙여 보세요.";
    return "";
  }

  function getMissionFooterIdleGuide(mission) {
    if (!mission) return "미션을 완료하면 약속으로 넘어갈 수 있어요.";
    if (mission.type === "order") return "순서대로 모두 누르면 약속으로 넘어갈 수 있어요.";
    if (mission.type === "dismiss") return "방해 알림을 모두 닫으면 약속으로 넘어갈 수 있어요.";
    if (mission.type === "transform") return "속상한 말을 모두 바꾸면 약속으로 넘어갈 수 있어요.";
    if (mission.type === "mask") return "개인정보를 모두 가리면 약속으로 넘어갈 수 있어요.";
    if (mission.type === "stamp") return "가져온 자료에 출처 스티커를 모두 붙이면 약속으로 넘어갈 수 있어요.";
    return "미션을 완료하면 약속으로 넘어갈 수 있어요.";
  }

  function getMissionIconForHub(mission) {
    if (!mission) return "📱";
    if (mission.type === "order") return "📱";
    if (mission.type === "dismiss") return "🔕";
    if (mission.type === "transform") return "💬";
    if (mission.type === "mask") return "🔒";
    if (mission.type === "stamp") return "🏷️";
    return "📱";
  }

  function renderInteractiveMissionHtml(value, mState, options) {
    var mission = value.mission;
    var isPractice = Boolean(options && options.isPractice);
    var targetCount = getMissionTargetCount(mission);
    var remaining = Math.max(0, targetCount - mState.pickedIds.length);
    var stepPillLabel = "완료!";

    if (!mState.completed) {
      if (mission.type === "order") {
        stepPillLabel = "다음 순서: " + (mState.pickedIds.length + 1) + "번";
      } else if (mission.type === "dismiss") {
        stepPillLabel = "남은 방해 알림: " + remaining + "개";
      } else if (mission.type === "transform") {
        stepPillLabel = "바꿀 말: " + remaining + "개";
      } else if (mission.type === "mask") {
        stepPillLabel = "가릴 개인정보: " + remaining + "개";
      } else if (mission.type === "stamp") {
        stepPillLabel = "붙일 스티커: " + remaining + "개";
      }
    }

    var screenInnerHtml = "";

    if (mission.type === "order") {
      screenInnerHtml =
        '<div class="mission-order-grid">' +
        mission.items
          .map(function (item) {
            var isDone = mState.pickedIds.indexOf(item.id) !== -1;
            var isWrong = !isDone && mState.wrongItemId === item.id;
            var cardClass = "mission-order-card";
            if (isDone) cardClass += " mission-order-card--done";
            if (isWrong) cardClass += " mission-order-card--wrong";
            var badgeLabel = isDone ? item.correctOrder + "번" : isWrong ? "다시" : "?번";

            return (
              '<button type="button" class="' +
              cardClass +
              '" data-action="pick-mission-item" data-item-id="' +
              escapeHtml(item.id) +
              '" aria-pressed="' +
              (isDone ? "true" : "false") +
              '"' +
              (isDone ? " disabled" : "") +
              ">" +
              '<span class="mission-order-badge">' +
              escapeHtml(badgeLabel) +
              "</span>" +
              '<span class="mission-order-emoji" aria-hidden="true">' +
              escapeHtml(item.emoji) +
              "</span>" +
              '<span class="mission-order-text">' +
              escapeHtml(item.text) +
              "</span>" +
              "</button>"
            );
          })
          .join("") +
        "</div>";
    } else if (mission.type === "dismiss") {
      screenInnerHtml =
        '<div class="mission-notif-list">' +
        mission.items
          .map(function (item) {
            var isDone = mState.pickedIds.indexOf(item.id) !== -1;
            var isWrong = !isDone && mState.wrongItemId === item.id;
            var rowClass = "mission-notif-row";
            if (isDone) rowClass += " mission-notif-row--done";
            if (isWrong) rowClass += " mission-notif-row--wrong";
            var actionLabel = isDone ? "닫힘 ✓" : isWrong ? "다시" : "✕ 닫기";

            return (
              '<button type="button" class="' +
              rowClass +
              '" data-action="pick-mission-item" data-item-id="' +
              escapeHtml(item.id) +
              '" aria-pressed="' +
              (isDone ? "true" : "false") +
              '"' +
              (isDone ? " disabled" : "") +
              ">" +
              '<span class="mission-notif-emoji" aria-hidden="true">' +
              escapeHtml(item.emoji) +
              "</span>" +
              '<span class="mission-notif-body">' +
              (item.appLabel
                ? '<span class="mission-notif-app">' + escapeHtml(item.appLabel) + "</span>"
                : "") +
              '<span class="mission-notif-text">' +
              escapeHtml(item.text) +
              "</span>" +
              "</span>" +
              '<span class="mission-notif-action">' +
              escapeHtml(actionLabel) +
              "</span>" +
              "</button>"
            );
          })
          .join("") +
        "</div>";
    } else if (mission.type === "transform") {
      screenInnerHtml =
        '<div class="mission-chat-list">' +
        mission.items
          .map(function (item) {
            var isDone = mState.pickedIds.indexOf(item.id) !== -1;
            var isWrong = !isDone && mState.wrongItemId === item.id;
            var rowClass = "mission-chat-row";
            if (isDone) rowClass += " mission-chat-row--done";
            if (isWrong) rowClass += " mission-chat-row--wrong";
            var emojiToShow = isDone && item.fixedEmoji ? item.fixedEmoji : item.emoji;
            var textToShow = isDone && item.fixedText ? item.fixedText : item.text;

            return (
              '<button type="button" class="' +
              rowClass +
              '" data-action="pick-mission-item" data-item-id="' +
              escapeHtml(item.id) +
              '" aria-pressed="' +
              (isDone ? "true" : "false") +
              '"' +
              (isDone ? " disabled" : "") +
              ">" +
              '<span class="mission-chat-emoji" aria-hidden="true">' +
              escapeHtml(emojiToShow) +
              "</span>" +
              '<span class="mission-chat-body">' +
              '<span class="mission-chat-sender">' +
              escapeHtml(item.sender || "") +
              "</span>" +
              '<span class="mission-chat-text">' +
              escapeHtml(textToShow) +
              "</span>" +
              "</span>" +
              (isDone
                ? '<span class="mission-chat-pill">바꿈 ✓</span>'
                : isWrong
                ? '<span class="mission-chat-pill">다시</span>'
                : '<span class="mission-chat-pill mission-chat-pill--idle">바꾸기</span>') +
              "</button>"
            );
          })
          .join("") +
        "</div>";
    } else if (mission.type === "mask") {
      screenInnerHtml =
        (mission.previewLead
          ? '<div class="mission-prompt-preview"><span aria-hidden="true">💬</span><span>' +
            escapeHtml(mission.previewLead) +
            "</span></div>"
          : "") +
        '<div class="mission-mask-grid">' +
        mission.items
          .map(function (item) {
            var isDone = mState.pickedIds.indexOf(item.id) !== -1;
            var isWrong = !isDone && mState.wrongItemId === item.id;
            var chipClass = "mission-mask-chip";
            if (isDone) chipClass += " mission-mask-chip--done";
            if (isWrong) chipClass += " mission-mask-chip--wrong";
            var emojiToShow = isDone ? "🔒" : item.emoji;
            var textToShow = isDone && item.maskedText ? item.maskedText : item.text;

            return (
              '<button type="button" class="' +
              chipClass +
              '" data-action="pick-mission-item" data-item-id="' +
              escapeHtml(item.id) +
              '" aria-pressed="' +
              (isDone ? "true" : "false") +
              '"' +
              (isDone ? " disabled" : "") +
              ">" +
              '<span class="mission-mask-emoji" aria-hidden="true">' +
              escapeHtml(emojiToShow) +
              "</span>" +
              '<span class="mission-mask-text">' +
              escapeHtml(textToShow) +
              "</span>" +
              (isDone
                ? '<span class="mission-mask-pill">가림 ✓</span>'
                : isWrong
                ? '<span class="mission-mask-pill">다시</span>'
                : '<span class="mission-mask-pill mission-mask-pill--idle">가리기</span>') +
              "</button>"
            );
          })
          .join("") +
        "</div>";
    } else if (mission.type === "stamp") {
      screenInnerHtml =
        '<div class="mission-stamp-grid">' +
        mission.items
          .map(function (item) {
            var isDone = mState.pickedIds.indexOf(item.id) !== -1;
            var isWrong = !isDone && mState.wrongItemId === item.id;
            var cardClass = "mission-stamp-card";
            if (isDone) cardClass += " mission-stamp-card--done";
            if (isWrong) cardClass += " mission-stamp-card--wrong";
            var stickerLabel = isDone
              ? "🏷️ " + (item.sourceSticker || "출처 표시 완료")
              : isWrong
              ? "다시"
              : "🏷️ 스티커 붙이기";

            return (
              '<button type="button" class="' +
              cardClass +
              '" data-action="pick-mission-item" data-item-id="' +
              escapeHtml(item.id) +
              '" aria-pressed="' +
              (isDone ? "true" : "false") +
              '"' +
              (isDone ? " disabled" : "") +
              ">" +
              '<span class="mission-stamp-main">' +
              '<span class="mission-stamp-emoji" aria-hidden="true">' +
              escapeHtml(item.emoji) +
              "</span>" +
              '<span class="mission-stamp-text">' +
              escapeHtml(item.text) +
              "</span>" +
              "</span>" +
              '<span class="mission-stamp-sticker">' +
              escapeHtml(stickerLabel) +
              "</span>" +
              "</button>"
            );
          })
          .join("") +
        "</div>";
    }

    var resultHtml = "";
    if (mState.completed) {
      var doneBtnHtml = isPractice
        ? '<button type="button" class="clay-btn clay-btn--sm" data-action="mission-hub-list">다른 미션 고르기</button>'
        : '<button type="button" class="clay-btn clay-btn--sm" data-action="room-next">약속 보러 가기</button>';
      resultHtml =
        '<div class="mission-result mission-result--done" aria-live="polite">' +
        '<div class="mission-result-copy">' +
        '<span class="mission-done-badge">미션 완료!</span>' +
        '<span class="mission-takeaway">' +
        escapeHtml(mission.takeaway) +
        "</span>" +
        "</div>" +
        doneBtnHtml +
        "</div>";
    } else if (mState.showHint) {
      resultHtml =
        '<div class="mission-result mission-result--hint" aria-live="polite">' +
        '<span class="mission-hint-badge">힌트</span>' +
        '<span class="mission-hint-text">' +
        escapeHtml(mission.hint) +
        "</span>" +
        "</div>";
    } else {
      resultHtml =
        '<div class="mission-result mission-result--idle" aria-live="polite">' +
        '<span class="mission-idle-text">' +
        escapeHtml(getMissionIdleResultText(mission)) +
        "</span>" +
        "</div>";
    }

    return (
      '<div class="mission-wrap">' +
      '<div class="mission-head">' +
      '<span class="mission-tag">미션</span>' +
      '<h2 class="mission-title">' +
      escapeHtml(mission.title) +
      "</h2>" +
      "</div>" +
      '<div class="mission-prompt-group">' +
      '<p class="mission-situation">' +
      escapeHtml(mission.situation) +
      "</p>" +
      '<p class="mission-instruction">' +
      escapeHtml(mission.instruction) +
      "</p>" +
      "</div>" +
      '<div class="dibot-device">' +
      '<div class="dibot-topbar">' +
      '<span class="dibot-camera" aria-hidden="true"></span>' +
      '<span class="dibot-title">' +
      escapeHtml(mission.deviceLabel || "디벗") +
      "</span>" +
      '<span class="dibot-step-pill">' +
      escapeHtml(stepPillLabel) +
      "</span>" +
      "</div>" +
      '<div class="dibot-screen">' +
      screenInnerHtml +
      "</div>" +
      "</div>" +
      resultHtml +
      "</div>"
    );
  }

  function applyMissionItemTap(value, mState, itemId) {
    var mission = value && value.mission;
    if (!isInteractiveMission(mission) || !mState || mState.completed) return;
    if (!itemId || mState.pickedIds.indexOf(itemId) !== -1) return;

    var pickedItem = mission.items.find(function (it) {
      return it.id === itemId;
    });
    if (!pickedItem) return;

    var isCorrect = false;
    if (mission.type === "order") {
      isCorrect = pickedItem.correctOrder === mState.pickedIds.length + 1;
    } else if (mission.type === "dismiss") {
      isCorrect = Boolean(pickedItem.shouldDismiss);
    } else if (mission.type === "transform") {
      isCorrect = Boolean(pickedItem.needsFix);
    } else if (mission.type === "mask") {
      isCorrect = Boolean(pickedItem.isPrivate);
    } else if (mission.type === "stamp") {
      isCorrect = Boolean(pickedItem.needsSource);
    }

    if (isCorrect) {
      mState.pickedIds.push(itemId);
      mState.wrongItemId = null;
      mState.showHint = false;
      if (mState.pickedIds.length >= getMissionTargetCount(mission)) {
        mState.completed = true;
      }
    } else {
      mState.wrongItemId = itemId;
      mState.showHint = true;
    }
  }

  function renderMissionHubScreen() {
    if (state.missionHubValueIndex !== null) {
      var value = CONTENT.values[state.missionHubValueIndex];
      var mState = state.missionHubStateByValue[value.id] || createEmptyMissionState();
      var practiceFooterGuide = mState.completed
        ? "미션 완료! 배지 진행에는 영향을 주지 않아요."
        : "연습용 미션이에요. 배지 진행에는 영향을 주지 않아요.";

      stageEl.innerHTML =
        '<section class="clay-panel clay-panel--themed screen-enter" style="' +
        getRoomThemeStyle(value) +
        '">' +
        '<div class="room-header">' +
        '<div class="room-title-group">' +
        '<span class="room-color-dot room-color-dot--' +
        escapeHtml(value.theme) +
        '"></span>' +
        '<h1 class="room-title">' +
        escapeHtml(value.name) +
        " 상황 미션</h1>" +
        "</div>" +
        "</div>" +
        '<div class="room-body">' +
        renderInteractiveMissionHtml(value, mState, { isPractice: true }) +
        "</div>" +
        '<div class="room-footer">' +
        '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="mission-hub-list">다른 미션 고르기</button>' +
        '<span class="room-helper-text">' +
        escapeHtml(practiceFooterGuide) +
        "</span>" +
        '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="reset-practice-mission">처음부터 다시</button>' +
        "</div>" +
        "</section>";
      return;
    }

    var cardsHtml = CONTENT.values
      .map(function (v, idx) {
        var mission = v.mission || {};
        return (
          '<button type="button" class="gallery-card gallery-card--' +
          escapeHtml(v.theme) +
          '" data-action="play-mission-hub" data-index="' +
          idx +
          '">' +
          '<div class="mission-hub-thumb" aria-hidden="true">' +
          escapeHtml(getMissionIconForHub(mission)) +
          "</div>" +
          '<div class="gallery-card-meta">' +
          '<span class="gallery-card-order">' +
          v.order +
          "번째 미션</span>" +
          '<span class="gallery-card-name">' +
          escapeHtml(v.name) +
          "</span>" +
          '<span class="mission-hub-subtitle">' +
          escapeHtml(mission.title || "상황 미션") +
          "</span>" +
          '<span class="gallery-card-play">미션 해 보기 ▶</span>' +
          "</div>" +
          "</button>"
        );
      })
      .join("");

    stageEl.innerHTML =
      '<section class="clay-panel clay-panel--wide screen-enter">' +
      '<div class="gallery-header">' +
      '<h1 class="gallery-title">미션 모아보기</h1>' +
      '<p class="gallery-desc">다섯 가지 핵심 가치 상황 미션을 골라 바로 해 볼 수 있어요. 배지 진행에는 영향을 주지 않아요.</p>' +
      "</div>" +
      '<div class="gallery-grid">' +
      cardsHtml +
      "</div>" +
      '<div class="room-footer">' +
      '<button type="button" class="clay-btn clay-btn--secondary clay-btn--sm" data-action="go-start">처음 화면으로</button>' +
      '<span class="room-helper-text">하고 싶은 미션을 눌러 디벗 화면을 체험해 보세요.</span>' +
      "</div>" +
      "</section>";
  }

  function startComicPlayback(mode) {
    var isGallery = mode === "gallery";
    if (isGallery) {
      if (state.screen !== "gallery" || state.galleryValueIndex === null) return;
    } else {
      if (state.screen !== "room" || state.roomStep !== "comic") return;
    }

    var valueIndex = isGallery ? state.galleryValueIndex : state.activeValueIndex;
    var value = CONTENT.values[valueIndex];
    if (!value || !value.comic) return;
    var comic = value.comic;
    var panels = Array.isArray(comic.panels)
      ? comic.panels.filter(Boolean)
      : [];
    var totalPanels = panels.length > 0 ? panels.length : 1;
    var durationMs = comic.panelDurationMs || 5000;

    // 다음 컷 이미지를 미리 불러와 전환 시 깜빡임 방지
    panels.forEach(function (p) {
      var src = typeof p === "string" ? p : p && p.imageUrl;
      if (src) {
        var pre = new Image();
        pre.src = src;
      }
    });

    var currentIdx = Math.min(
      isGallery ? state.galleryPanelIndex : state.comicPanelIndex,
      totalPanels - 1
    );
    var activePanel = panels[currentIdx];
    var panelAudioUrl =
      activePanel && typeof activePanel === "object"
        ? activePanel.audioUrl
        : comic.audioUrl;
    if (panelAudioUrl) {
      playComicVoice(panelAudioUrl);
    }

    var endPct = ((currentIdx + 1) / totalPanels) * 100;
    var fillEl = document.getElementById("comic-progress-fill");
    if (fillEl) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          var liveFill = document.getElementById("comic-progress-fill");
          if (!liveFill) return;
          liveFill.style.transition = "width " + durationMs + "ms linear";
          liveFill.style.width = endPct + "%";
        });
      });
    }

    state.comicTimerId = setTimeout(function () {
      state.comicTimerId = null;
      if (isGallery) {
        if (state.screen !== "gallery" || state.galleryValueIndex !== valueIndex) {
          return;
        }
        if (currentIdx < totalPanels - 1) {
          state.galleryPanelIndex = currentIdx + 1;
          render();
        } else {
          state.galleryValueIndex = null;
          state.galleryPanelIndex = 0;
          render();
        }
        return;
      }

      if (state.screen !== "room" || state.roomStep !== "comic") return;
      if (currentIdx < totalPanels - 1) {
        state.comicPanelIndex = currentIdx + 1;
        render();
      } else {
        var steps = getActiveRoomSteps(value);
        var comicPos = steps.indexOf("comic");
        if (comicPos !== -1 && comicPos + 1 < steps.length) {
          state.roomStep = steps[comicPos + 1];
          render();
        }
      }
    }, durationMs);
  }

  function render() {
    clearComicTimer();
    renderBackground();
    renderTopBar();
    if (state.screen === "start") {
      renderStartScreen();
    } else if (state.screen === "corridor") {
      renderCorridorScreen();
    } else if (state.screen === "gallery") {
      renderGalleryScreen();
      if (state.galleryValueIndex !== null) {
        startComicPlayback("gallery");
      }
    } else if (state.screen === "missionHub") {
      renderMissionHubScreen();
    } else if (state.screen === "stickers") {
      renderStickersScreen();
    } else if (state.screen === "room") {
      renderRoomScreen();
      if (state.roomStep === "comic") {
        startComicPlayback("room");
      }
    } else if (state.screen === "certificate") {
      renderCertificateScreen({ isExample: false });
    } else if (state.screen === "certExample") {
      renderCertificateScreen({ isExample: true });
    }
  }

  function handleAction(action, target) {
    if (action === "go-start") {
      state.galleryValueIndex = null;
      state.galleryPanelIndex = 0;
      state.missionHubValueIndex = null;
      state.stickerMessage = "";
      state.screen = "start";
      render();
      return;
    }

    if (action === "go-stickers") {
      state.stickerMessage = "";
      state.screen = "stickers";
      render();
      return;
    }

    if (action === "switch-sticker-tab") {
      var nextTab = target.getAttribute("data-tab");
      if (nextTab === "nametag" || nextTab === "sheet") {
        state.stickerTab = nextTab;
        render();
      }
      return;
    }

    if (action === "print-stickers") {
      window.print();
      return;
    }

    if (action === "download-stickers-png") {
      downloadStickersPng();
      return;
    }

    if (action === "go-cert-example") {
      state.certMessage = "";
      state.screen = "certExample";
      render();
      return;
    }

    if (action === "go-gallery" || action === "gallery-list") {
      state.galleryValueIndex = null;
      state.galleryPanelIndex = 0;
      state.screen = "gallery";
      render();
      return;
    }

    if (action === "play-gallery-comic") {
      var gIdx = Number(target.getAttribute("data-index"));
      state.galleryValueIndex = gIdx;
      state.galleryPanelIndex = 0;
      state.screen = "gallery";
      render();
      return;
    }

    if (action === "go-mission-hub" || action === "mission-hub-list") {
      state.missionHubValueIndex = null;
      state.screen = "missionHub";
      render();
      return;
    }

    if (action === "play-mission-hub") {
      var mHubIdx = Number(target.getAttribute("data-index"));
      var mHubVal = CONTENT.values[mHubIdx];
      if (mHubVal) {
        state.missionHubStateByValue[mHubVal.id] = createEmptyMissionState();
      }
      state.missionHubValueIndex = mHubIdx;
      state.screen = "missionHub";
      render();
      return;
    }

    if (action === "reset-practice-mission") {
      if (state.screen !== "missionHub" || state.missionHubValueIndex === null) return;
      var resetVal = CONTENT.values[state.missionHubValueIndex];
      if (resetVal) {
        state.missionHubStateByValue[resetVal.id] = createEmptyMissionState();
      }
      render();
      return;
    }

    if (action === "go-corridor") {
      state.screen = "corridor";
      render();
      return;
    }

    if (action === "enter-door") {
      var idx = Number(target.getAttribute("data-index"));
      state.activeValueIndex = idx;
      var value = CONTENT.values[idx];
      var steps = getActiveRoomSteps(value);
      state.comicPanelIndex = 0;
      state.roomStep = steps[0];
      state.screen = "room";
      render();
      return;
    }

    if (action === "room-prev") {
      var curValue = CONTENT.values[state.activeValueIndex];
      var stepsPrev = getActiveRoomSteps(curValue);
      var posPrev = stepsPrev.indexOf(state.roomStep);
      if (posPrev <= 0) {
        state.screen = "corridor";
      } else {
        state.roomStep = stepsPrev[posPrev - 1];
        if (state.roomStep === "comic") {
          state.comicPanelIndex = 0;
        }
      }
      render();
      return;
    }

    if (action === "room-next") {
      var nextValue = CONTENT.values[state.activeValueIndex];
      if (state.roomStep === "comic") return;
      if (state.roomStep === "mission" && isInteractiveMission(nextValue.mission)) {
        var mCheck = state.missionStateByValue[nextValue.id];
        if (!mCheck || !mCheck.completed) return;
      }
      var stepsNext = getActiveRoomSteps(nextValue);
      var posNext = stepsNext.indexOf(state.roomStep);
      if (posNext < stepsNext.length - 1) {
        state.roomStep = stepsNext[posNext + 1];
      }
      render();
      return;
    }

    if (action === "pick-mission-item" || action === "pick-order-item") {
      var isHubMode = state.screen === "missionHub" && state.missionHubValueIndex !== null;
      var targetValue = isHubMode
        ? CONTENT.values[state.missionHubValueIndex]
        : CONTENT.values[state.activeValueIndex];
      if (!targetValue) return;
      var targetState = isHubMode
        ? state.missionHubStateByValue[targetValue.id]
        : state.missionStateByValue[targetValue.id];
      var itemId = target.getAttribute("data-item-id");
      applyMissionItemTap(targetValue, targetState, itemId);
      render();
      return;
    }

    if (action === "pick-mission") {
      var vMission = CONTENT.values[state.activeValueIndex];
      state.missionSelectedByValue[vMission.id] = Number(target.getAttribute("data-choice"));
      render();
      return;
    }

    if (action === "toggle-promise") {
      var vPromise = CONTENT.values[state.activeValueIndex];
      var pIdx = Number(target.getAttribute("data-promise"));
      state.checkedByValue[vPromise.id][pIdx] = !state.checkedByValue[vPromise.id][pIdx];
      render();
      return;
    }

    if (action === "earn-badge") {
      var vBadge = CONTENT.values[state.activeValueIndex];
      var allChecked = state.checkedByValue[vBadge.id].every(Boolean);
      if (!allChecked) return;
      state.earnedBadges[vBadge.id] = true;
      state.roomStep = "badge";
      render();
      return;
    }

    if (action === "next-unearned-door") {
      var nextIdx = CONTENT.values.findIndex(function (v) {
        return !state.earnedBadges[v.id];
      });
      if (nextIdx === -1) {
        state.screen = "certificate";
      } else {
        state.activeValueIndex = nextIdx;
        var nextV = CONTENT.values[nextIdx];
        state.comicPanelIndex = 0;
        state.roomStep = getActiveRoomSteps(nextV)[0];
        state.screen = "room";
      }
      render();
      return;
    }

    if (action === "go-certificate") {
      if (getEarnedCount() < CONTENT.values.length) return;
      state.certMessage = "";
      state.screen = "certificate";
      render();
      return;
    }

    if (action === "clear-sign") {
      var canvas = document.getElementById("sign-canvas");
      if (canvas) {
        var ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      state.signatureDataUrl = "";
      state.hasSignature = false;
      return;
    }

    if (action === "download-png") {
      downloadCertificatePng();
      return;
    }
  }

  document.addEventListener("click", function (ev) {
    var actionTarget = ev.target.closest("[data-action]");
    if (!actionTarget) return;
    var action = actionTarget.getAttribute("data-action");
    handleAction(action, actionTarget);
  });

  render();
})();
