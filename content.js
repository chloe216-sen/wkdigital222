/* ============================================================================
 * [콘텐츠 수정 파일] 학교명, 안내 문구, 5대 가치 설명, 약속, 이미지/음성 경로를
 * 이곳 한 곳에서만 고치면 웹앱 전체와 다짐서에 바로 반영됩니다.
 * ============================================================================ */

window.APP_CONTENT = {
  // 시작 화면 맨 위에 들어가는 출처 안내 한 줄
  guidelineNotice:
    "서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」을 바탕으로 만들었어요.",

  // 학교 이름과 약속 제목
  schoolName: "서울원광초등학교",
  pledgeTitle: "AI·에듀테크 활용 약속",
  appSubtitle: "비밀 기지 5개의 문을 열고 나만의 약속 다짐서를 완성해요!",

  // 생성형 AI로 만든 그림·만화·목소리·배지 바로 아래에 붙는 작은 회색 안내 문구
  aiCreditText: "생성형 AI로 제작",
  comicAiCredit: "그림·목소리: 생성형 AI로 제작",
  badgeAiCredit: "배지 그림: 생성형 AI로 제작",

  // 비밀 기지 탐험 지도 배경 그림 (시작·가치 선택 화면은 선명하게, 나머지 화면은 연하게 깔림)
  backgroundImage: "./src/assets/images/secret_base_roadmap_1797410628825.jpg",
  backgroundAiCredit: "배경 그림: 생성형 AI로 제작",

  // 교표 설정
  emblem: {
    label: "서울원광초등학교 교표",
    imageUrl: "./src/assets/images/school_emblem.png",
    isAiGenerated: false
  },

  // 최종 다짐서에 들어가는 전체 다짐 문구
  pledgeStatement:
    "나는 서울원광초등학교 학생으로서 AI·에듀테크를 스스로 생각하며 바르고 안전하게 활용하고, 친구와 함께 성장할 것을 약속합니다.",

  // 5대 핵심 가치 (주도성, 합목적성, 포용성, 안전성, 투명성)
  // ※ comic.enabled 또는 mission.enabled 를 true로 바꾸고 내용을 채우면
  //   가치마다 [만화 → 설명 → 미션 → 약속 → 배지] 순서로 자동 진행됩니다.
  //   만화가 없는 가치는 [설명] 단계부터 바로 시작합니다.
  values: [
    {
      id: "agency",
      order: 1,
      name: "주도성",
      doorName: "1번 문 · 주도성",
      theme: "yellow",
      keyColor: "#FFD54F",
      accentColor: "#E5A900",
      inkColor: "#6F4500",
      softBg: "#FFF6D6",
      mapPos: { x: 19.5, y: 66 },
      comic: {
        enabled: true,
        title: "4컷 만화",
        imageUrl: "",
        panelDurationMs: 5000,
        panels: [
          {
            imageUrl: "./src/assets/images/agency_comic_1.jpg",
            audioUrl: "./src/assets/audio/agency_1.mp3",
            speaker: "하늘",
            line: "디벗에서 딱 맞는 답을 금방 찾았네!",
            bubblePos: "top-left-narrow",
            tail: "right-down"
          },
          {
            imageUrl: "./src/assets/images/agency_comic_2.jpg",
            audioUrl: "./src/assets/audio/agency_2.mp3",
            speaker: "하늘",
            line: "확인 안 하고 그냥 공책에 다 적어야지.",
            bubblePos: "top-left-narrow",
            tail: "right-down"
          },
          {
            imageUrl: "./src/assets/images/agency_comic_3.jpg",
            audioUrl: "./src/assets/audio/agency_3.mp3",
            speaker: "선생님",
            line: "하늘아, 책이랑 비교해 보면 어떨까?",
            bubblePos: "top-left-mid",
            tail: "right"
          },
          {
            imageUrl: "./src/assets/images/agency_comic_4.jpg",
            audioUrl: "./src/assets/audio/agency_4.mp3",
            speaker: "하늘",
            line: "선생님, 책에서 다시 찾아 확인했어요!",
            bubblePos: "top-left-mid",
            tail: "bottom-left"
          }
        ],
        audioUrl: "",
        isAiGenerated: true
      },
      description: "AI·에듀테크는 돕는 도구이며, 내가 스스로 판단해요.",
      mission: {
        enabled: true,
        type: "order",
        title: "배움 순서대로 차례차례 누르기",
        situation: "사회 시간에 '우리 고장의 옛이야기'를 조사하려고 디벗을 열었어요.",
        instruction: "주도적으로 공부하려면 어떤 순서로 해야 할지 1번부터 4번까지 차례대로 눌러요.",
        deviceLabel: "디벗 · 오늘의 배움 보드",
        hint: "디벗을 켜기 전에 먼저 내 생각을 정리하고, 찾은 뒤에는 확인과 되돌아보기까지 차례대로 해 보아요.",
        takeaway: "디벗을 쓰기 전 스스로 생각하고, 확인하며, 학습 기록으로 성장을 돌아보는 내가 진짜 주인이에요.",
        items: [
          {
            id: "search",
            emoji: "📱",
            text: "디벗을 켜고 필요한 자료 찾아보기",
            correctOrder: 2
          },
          {
            id: "think",
            emoji: "💭",
            text: "내 생각 먼저 떠올려 공책에 적어 보기",
            correctOrder: 1
          },
          {
            id: "reflect",
            emoji: "🌱",
            text: "학습 기록을 보며 내가 배운 점 돌아보기",
            correctOrder: 4
          },
          {
            id: "verify",
            emoji: "📖",
            text: "찾은 내용이 맞는지 교과서나 선생님께 확인하기",
            correctOrder: 3
          }
        ]
      },
      promises: [
        {
          text: "디벗과 에듀테크를 쓰기 전에 스스로 먼저 생각하는 시간을 갖겠습니다.",
          source: "활용 전·40쪽"
        },
        {
          text: "찾은 정보를 책이나 선생님께 다시 질문하며 맞는지 확인하겠습니다.",
          source: "활용 중·40쪽"
        },
        {
          text: "에듀테크 플랫폼의 학습 기록을 보며 내가 자라는 모습을 확인하겠습니다.",
          source: "활용 후·41쪽"
        }
      ],
      badge: {
        name: "주도성 배지",
        imageUrl: "./src/assets/images/badge_agency.png",
        isAiGenerated: true
      }
    },
    {
      id: "purposefulness",
      order: 2,
      name: "합목적성",
      doorName: "2번 문 · 합목적성",
      theme: "sky",
      keyColor: "#5BC0F8",
      accentColor: "#209EE3",
      inkColor: "#0C476B",
      softBg: "#DFF2FF",
      mapPos: { x: 39.5, y: 40 },
      comic: {
        enabled: true,
        title: "4컷 만화",
        imageUrl: "",
        panelDurationMs: 5000,
        panels: [
          {
            imageUrl: "./src/assets/images/purposefulness_comic_1.jpg",
            audioUrl: "./src/assets/audio/purposefulness_1.mp3",
            speaker: "하늘",
            line: "오늘 수업 자료를 디벗으로 찾아볼까?",
            bubblePos: "top-left-narrow",
            tail: "right-down"
          },
          {
            imageUrl: "./src/assets/images/purposefulness_comic_2.jpg",
            audioUrl: "./src/assets/audio/purposefulness_2.mp3",
            speaker: "하늘",
            line: "잠깐만! 옆에 뜬 재미있는 영상도 볼까?",
            bubblePos: "top-left-narrow",
            tail: "right-down"
          },
          {
            imageUrl: "./src/assets/images/purposefulness_comic_3.jpg",
            audioUrl: "./src/assets/audio/purposefulness_3.mp3",
            speaker: "수아",
            line: "하늘아, 오늘의 학습 목표를 먼저 떠올려 봐!",
            bubblePos: "top-right-mid",
            tail: "bottom-right"
          },
          {
            imageUrl: "./src/assets/images/purposefulness_comic_4.jpg",
            audioUrl: "./src/assets/audio/purposefulness_4.mp3",
            speaker: "하늘",
            line: "맞아! 배움 목표에 맞게 디벗을 써야지.",
            bubblePos: "top-left-mid",
            tail: "bottom-left"
          }
        ],
        audioUrl: "",
        isAiGenerated: true
      },
      description: "기술 자체보다 나의 배움과 성장에 도움이 될 때만 써요.",
      mission: {
        enabled: true,
        type: "dismiss",
        title: "공부와 상관없는 알림 닫기",
        situation: "수학 시간, 디벗으로 분수 문제를 풀고 있는데 화면 위쪽에 알림이 여러 개 떴어요.",
        instruction: "수업과 상관없는 알림만 ✕를 눌러 닫아요.",
        deviceLabel: "디벗 · 알림 창",
        hint: "이 알림은 수학 공부에 꼭 필요한 알림이에요. 수업과 상관없는 알림만 골라 닫아 보세요.",
        takeaway: "단순한 호기심이나 재미를 부르는 알림은 닫고, 오늘의 학습 목표에 맞게 디벗을 써요.",
        items: [
          {
            id: "math-card",
            emoji: "📐",
            appLabel: "수학 배움 앱",
            text: "분수 개념 1분 복습 카드가 도착했어요",
            shouldDismiss: false
          },
          {
            id: "game-invite",
            emoji: "🎮",
            appLabel: "게임 친구",
            text: "친구들이 지금 같이 게임하자고 초대했어요",
            shouldDismiss: true
          },
          {
            id: "toy-video",
            emoji: "🎬",
            appLabel: "동영상 채널",
            text: "인기 유튜버의 신기한 장난감 새 영상!",
            shouldDismiss: true
          },
          {
            id: "teacher-notice",
            emoji: "📝",
            appLabel: "학급 배움터",
            text: "선생님이 수학 활동지 제출 알림을 보냈어요",
            shouldDismiss: false
          }
        ]
      },
      promises: [
        {
          text: "디벗과 에듀테크를 수업을 위한 학습 도구로만 사용하겠습니다.",
          source: "활용 전·40쪽"
        },
        {
          text: "단순한 호기심이나 재미가 아니라, 원래의 학습 목표에 맞게 활용하겠습니다.",
          source: "활용 중·40쪽"
        },
        {
          text: "배움을 마친 뒤에도 학습 목적 없이 무분별하게 사용하지 않겠습니다.",
          source: "활용 후·41쪽"
        }
      ],
      badge: {
        name: "합목적성 배지",
        imageUrl: "./src/assets/images/badge_purposefulness.png",
        isAiGenerated: true
      }
    },
    {
      id: "inclusiveness",
      order: 3,
      name: "포용성",
      doorName: "3번 문 · 포용성",
      theme: "mint",
      keyColor: "#3DD6A0",
      accentColor: "#17B57E",
      inkColor: "#09523B",
      softBg: "#D6F8EC",
      mapPos: { x: 53.5, y: 73 },
      comic: {
        enabled: true,
        title: "4컷 만화",
        imageUrl: "",
        panelDurationMs: 5000,
        panels: [
          {
            imageUrl: "./src/assets/images/inclusiveness_comic_1.jpg",
            audioUrl: "./src/assets/audio/inclusiveness_1.mp3",
            speaker: "하늘",
            line: "나는 디벗 수업 화면을 금방 열었어!",
            bubblePos: "top-left-narrow",
            tail: "right-down"
          },
          {
            imageUrl: "./src/assets/images/inclusiveness_comic_2.jpg",
            audioUrl: "./src/assets/audio/inclusiveness_2.mp3",
            speaker: "하늘",
            line: "내 과제부터 얼른 혼자 다 끝내야지.",
            bubblePos: "top-right-mid",
            tail: "bottom-right"
          },
          {
            imageUrl: "./src/assets/images/inclusiveness_comic_3.jpg",
            audioUrl: "./src/assets/audio/inclusiveness_3.mp3",
            speaker: "민준",
            line: "어떡하지? 디벗 화면이 자꾸 안 넘어가.",
            bubblePos: "top-right-mid",
            tail: "bottom-right"
          },
          {
            imageUrl: "./src/assets/images/inclusiveness_comic_4.jpg",
            audioUrl: "./src/assets/audio/inclusiveness_4.mp3",
            speaker: "하늘",
            line: "내가 알려 줄게! 같이 천천히 해 보자.",
            bubblePos: "top-left-mid",
            tail: "bottom-left"
          }
        ],
        audioUrl: "",
        isAiGenerated: true
      },
      description: "누구도 빠지지 않고 친구 모두가 함께 참여하고 배워요.",
      mission: {
        enabled: true,
        type: "transform",
        title: "친절한 모둠 채팅방 만들기",
        situation: "모둠 발표를 준비하는 디벗 채팅방에 친구들이 차례로 메시지를 올렸어요.",
        instruction: "친구를 속상하게 하거나 따돌리는 말만 눌러서 따뜻한 말로 바꾸어요.",
        deviceLabel: "디벗 · 모둠 채팅방",
        hint: "이 말은 친구를 속상하게 하는 말이 아니에요. 친구를 핀잔주거나 빼놓으려는 말만 눌러 바꾸어 보아요.",
        takeaway: "서투른 친구를 기다리고 함께 도우며, 모두가 즐겁게 참여하는 배움을 만들어요.",
        items: [
          {
            id: "chat-seoyeon",
            emoji: "🙋",
            sender: "서연",
            text: "우리 모둠 사진 모으는 일부터 같이 시작해 볼까?",
            needsFix: false
          },
          {
            id: "chat-minsu",
            emoji: "😒",
            sender: "민수",
            text: "디벗도 못 다루면서 왜 우리 모둠에 들어왔어?",
            needsFix: true,
            fixedEmoji: "😊",
            fixedText: "헷갈리는 부분이 있으면 내가 옆에서 천천히 알려 줄게!"
          },
          {
            id: "chat-jiwoo",
            emoji: "⏳",
            sender: "지우",
            text: "발표 순서를 정하는 데 조금 더 시간이 필요해.",
            needsFix: false
          },
          {
            id: "chat-taeo",
            emoji: "😤",
            sender: "태오",
            text: "느린 친구는 빼고 그냥 우리끼리 빨리 끝내자.",
            needsFix: true,
            fixedEmoji: "🤝",
            fixedText: "우리 다 같이 이해할 수 있게 조금만 맞춰서 같이 해 보자!"
          }
        ]
      },
      promises: [
        {
          text: "선생님, 친구와 함께 협력하며 서로 소통하는 자세로 준비하겠습니다.",
          source: "활용 전·40쪽"
        },
        {
          text: "디벗과 에듀테크를 쓰기 어려워하는 친구가 있을 때 함께 도와주겠습니다.",
          source: "활용 중·40쪽"
        },
        {
          text: "나 혼자만의 성취가 아니라, 친구들과 함께 성장하도록 노력하겠습니다.",
          source: "활용 후·41쪽"
        }
      ],
      badge: {
        name: "포용성 배지",
        imageUrl: "./src/assets/images/badge_inclusiveness.png",
        isAiGenerated: true
      }
    },
    {
      id: "safety",
      order: 4,
      name: "안전성",
      doorName: "4번 문 · 안전성",
      theme: "coral",
      keyColor: "#FF7B9C",
      accentColor: "#EE5279",
      inkColor: "#7F1433",
      softBg: "#FFE1E9",
      mapPos: { x: 71.5, y: 41 },
      comic: {
        enabled: true,
        title: "4컷 만화",
        imageUrl: "",
        panelDurationMs: 5000,
        panels: [
          {
            imageUrl: "./src/assets/images/safety_comic_1.jpg",
            audioUrl: "./src/assets/audio/safety_1.mp3",
            speaker: "하늘",
            line: "수업에 쓸 디벗을 내 자리로 가져가자!",
            bubblePos: "top-left-narrow",
            tail: "right-down"
          },
          {
            imageUrl: "./src/assets/images/safety_comic_2.jpg",
            audioUrl: "./src/assets/audio/safety_2.mp3",
            speaker: "하늘",
            line: "가벼우니까 한 손으로 휙 들고 가야지.",
            bubblePos: "top-left-narrow",
            tail: "right-down"
          },
          {
            imageUrl: "./src/assets/images/safety_comic_3.jpg",
            audioUrl: "./src/assets/audio/safety_3.mp3",
            speaker: "선생님",
            line: "하늘아, 떨어져! 꼭 두 손으로 잡아야 해.",
            bubblePos: "top-left-mid",
            tail: "right"
          },
          {
            imageUrl: "./src/assets/images/safety_comic_4.jpg",
            audioUrl: "./src/assets/audio/safety_4.mp3",
            speaker: "하늘",
            line: "이제 두 손으로 꼭 잡고 안전하게 쓸게요!",
            bubblePos: "top-left-mid",
            tail: "bottom-left"
          }
        ],
        audioUrl: "",
        isAiGenerated: true
      },
      description: "몸과 마음의 안전, 소중한 개인정보를 빈틈없이 지켜요.",
      mission: {
        enabled: true,
        type: "mask",
        title: "질문 보내기 전 개인정보 가리기",
        situation: "체험학습 가는 방법을 알아보려고 디벗 AI 질문 창에 질문을 적었어요.",
        instruction: "질문을 보내기 전에 이름·주소·전화번호처럼 알려 주면 안 되는 개인정보만 눌러서 가려요.",
        deviceLabel: "디벗 · AI 질문 입력창",
        hint: "이 내용은 질문을 위해 꼭 필요한 말이에요. 이름, 집 주소, 전화번호 같은 개인정보만 눌러 가려 보아요.",
        takeaway: "이름·주소·전화번호 같은 소중한 개인정보와 계정 정보는 입력하거나 남에게 알리지 않아요.",
        previewLead: "보낼 질문 조각을 확인하고 개인정보만 눌러 가리세요",
        items: [
          {
            id: "priv-name",
            emoji: "🧒",
            text: "3학년 2반 김하늘",
            isPrivate: true,
            maskedText: "○○○ (이름 가림)"
          },
          {
            id: "safe-place",
            emoji: "🏛️",
            text: "어린이 과학 박물관",
            isPrivate: false
          },
          {
            id: "priv-address",
            emoji: "🏠",
            text: "원광아파트 102동 504호",
            isPrivate: true,
            maskedText: "○○○ (주소 가림)"
          },
          {
            id: "priv-phone",
            emoji: "📞",
            text: "010-1234-5678",
            isPrivate: true,
            maskedText: "○○○ (전화번호 가림)"
          },
          {
            id: "safe-question",
            emoji: "🚌",
            text: "토요일 오전 10시 가는 방법",
            isPrivate: false
          }
        ]
      },
      promises: [
        {
          text: "이름·주소·전화번호 같은 개인정보와 디벗 계정 정보를 남에게 알리거나 입력하지 않겠습니다.",
          source: "활용 전·40쪽"
        },
        {
          text: "수업 중에는 디벗으로 게임·유튜브·SNS처럼 수업과 무관한 콘텐츠를 보지 않겠습니다.",
          source: "활용 중·40쪽"
        },
        {
          text: "디벗을 소중하게 다루어 떨어뜨리지 않고 안전한 방법(이동·보관·사용)으로 쓰겠습니다.",
          source: "활용 전·40쪽"
        }
      ],
      badge: {
        name: "안전성 배지",
        imageUrl: "./src/assets/images/badge_safety.png",
        isAiGenerated: true
      }
    },
    {
      id: "transparency",
      order: 5,
      name: "투명성",
      doorName: "5번 문 · 투명성",
      theme: "lavender",
      keyColor: "#9B87F5",
      accentColor: "#7A63E6",
      inkColor: "#3C227A",
      softBg: "#EBE5FF",
      mapPos: { x: 81.5, y: 71 },
      comic: {
        enabled: true,
        title: "4컷 만화",
        imageUrl: "",
        panelDurationMs: 5000,
        panels: [
          {
            imageUrl: "./src/assets/images/transparency_comic_1.jpg",
            audioUrl: "./src/assets/audio/transparency_1.mp3",
            speaker: "하늘",
            line: "디벗 사진으로 멋진 발표 그림을 만들자!",
            bubblePos: "top-right-narrow",
            tail: "left-down"
          },
          {
            imageUrl: "./src/assets/images/transparency_comic_2.jpg",
            audioUrl: "./src/assets/audio/transparency_2.mp3",
            speaker: "하늘",
            line: "어디서 가져왔는지는 안 써도 괜찮겠지?",
            bubblePos: "top-right-narrow",
            tail: "left-down"
          },
          {
            imageUrl: "./src/assets/images/transparency_comic_3.jpg",
            audioUrl: "./src/assets/audio/transparency_3.mp3",
            speaker: "선생님",
            line: "하늘아, 가져온 자료의 출처를 꼭 밝혀 볼까?",
            bubblePos: "top-left-mid",
            tail: "right"
          },
          {
            imageUrl: "./src/assets/images/transparency_comic_4.jpg",
            audioUrl: "./src/assets/audio/transparency_4.mp3",
            speaker: "하늘",
            line: "네! 가져온 자료의 출처도 정직하게 썼어요.",
            bubblePos: "top-left-mid",
            tail: "bottom-left"
          }
        ],
        audioUrl: "",
        isAiGenerated: true
      },
      description: "어디에서 도움을 받았는지 숨기지 않고 정직하게 알려요.",
      mission: {
        enabled: true,
        type: "stamp",
        title: "가져온 자료에 출처 스티커 붙이기",
        situation: "'우리 동네 나무' 발표 자료 슬라이드 4칸을 완성하고 있어요.",
        instruction: "내가 직접 만든 것이 아니라 책·인터넷·AI에서 가져온 자료만 눌러 '출처' 스티커를 붙여요.",
        deviceLabel: "디벗 · 발표 자료 만들기",
        hint: "내가 직접 찍거나 공책에 쓴 것은 출처 스티커를 안 붙여도 돼요. 다른 곳에서 가져온 자료만 눌러 보세요.",
        takeaway: "내가 직접 만든 부분과 책·인터넷·AI에서 가져온 자료를 구분해 출처를 정직하게 밝혀요.",
        items: [
          {
            id: "own-photo",
            emoji: "📷",
            text: "내가 학교 화단에서 직접 찍은 은행나무 사진",
            needsSource: false
          },
          {
            id: "web-text",
            emoji: "🌐",
            text: "국립수목원 누리집에서 가져온 은행나무 설명",
            needsSource: true,
            sourceSticker: "출처: 국립수목원 누리집"
          },
          {
            id: "own-note",
            emoji: "✏️",
            text: "내가 느낀 점을 공책에 써서 옮긴 발표 문장",
            needsSource: false
          },
          {
            id: "ai-art",
            emoji: "🤖",
            text: "AI가 그려 준 가을 나무 그림 자료",
            needsSource: true,
            sourceSticker: "출처: 생성형 AI 제작"
          }
        ]
      },
      promises: [
        {
          text: "디벗과 에듀테크를 어디까지 쓸 수 있는지 선생님께 미리 안내받겠습니다.",
          source: "활용 전·40쪽"
        },
        {
          text: "내가 만든 결과물에서 가져온 자료의 출처를 정직하게 밝히고 표시하겠습니다.",
          source: "활용 중·40쪽"
        },
        {
          text: "활동을 마친 뒤 가져온 자료의 출처와 내가 스스로 생각한 부분을 구분하여 밝히겠습니다.",
          source: "활용 후·41쪽"
        }
      ],
      badge: {
        name: "투명성 배지",
        imageUrl: "./src/assets/images/badge_transparency.png",
        isAiGenerated: true
      }
    }
  ]
};
