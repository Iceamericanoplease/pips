/*
  P∞INFINITE 교육용 프로토타입
  이번 단계: 공통 화면, 홈, RECORD, P-ONCE 저장
  라이브러리 열람은 학과 공개 카드만 읽는다.
  MY ARCHIVE는 내 기록과 내가 저장한 카드를 관리한다.
  P-TRACE는 답변 입력, 임시저장, 팝업 미리보기, 다음 단계 이동을 한다.
  P-PASSPORT는 작성자 확인과 공개 범위를 저장한다.
  PIP STUDIO는 가상 관리자가 학과 공개 요청을 검토한다. 모의 권한이다.
  ASK PIP은 열람 가능한 자료만 키워드로 찾고, 외부 AI API는 호출하지 않는다.
  회원과 동아리 소속은 교육용 모의 권한이다. 비밀번호와 실제 메일은 저장하지 않는다.
  저장소:
    p_infinite_records_v1
    p_infinite_bookmarks_v1
    p_infinite_inquiries_v1
    p_infinite_session_v1
    p_infinite_admin_logs_v1
    p_infinite_ask_history_v1
*/

(function () {
  var KEYS = {
    records: "p_infinite_records_v1",
    bookmarks: "p_infinite_bookmarks_v1",
    inquiries: "p_infinite_inquiries_v1",
    session: "p_infinite_session_v1",
    logs: "p_infinite_admin_logs_v1",
    questions: "p_infinite_questions_v1",
    answers: "p_infinite_answers_v1",
    comments: "p_infinite_comments_v1",
    knowledge: "p_infinite_knowledge_v1",
    faq: "p_infinite_faq_v1",
    ask: "p_infinite_ask_history_v1",
    members: "p_infinite_members_v1",
    departments: "p_infinite_departments_v1",
    clubs: "p_infinite_clubs_v1",
    memberships: "p_infinite_memberships_v1",
    requests: "p_infinite_join_requests_v1",
    roles: "p_infinite_roles_v1",
    reactions: "p_infinite_reactions_v1"
  };

  var USERS = [
    { authorId: "S01", groupId: "NEOUL", groupName: "너울", role: "student" },
    { authorId: "S02", groupId: "NEOUL", groupName: "너울", role: "student" },
    { authorId: "S03", groupId: "WHY", groupName: "WHY NOT", role: "student" },
    { authorId: "A02", groupId: "", groupName: "플랫폼 운영 담당자", role: "admin" }
  ];

  var STATUS_LABEL = {
    draft: "초안",
    pending: "검토 대기",
    approved: "승인",
    returned: "수정 요청"
  };

  var VIS_LABEL = {
    private: "나만 보기",
    club: "해당 동아리원에게만 공개",
    department: "행정학과 전체"
  };

  // V4: 활동 유형은 다섯 가지. 이전 기록의 유형 값은 저장된 그대로 두고 화면에서만 새 유형으로 묶는다.
  var NEW_CATEGORIES = ["공모전", "대외활동", "동아리 자체 활동", "학과 주최 및 연계 활동", "기타"];
  // V5: 개인 활동 기록은 4개, 동아리 활동 기록은 '동아리 자체 활동'을 맨 앞에 더해 5개.
  var PERSONAL_CATEGORIES = ["공모전", "대외활동", "학과 주최 및 연계 활동", "기타"];
  var CLUB_CATEGORIES = ["공모전", "대외활동", "동아리 자체 활동", "학과 주최 및 연계 활동", "기타"];
  var CATEGORIES = NEW_CATEGORIES.slice();
  var LEGACY_CATEGORY = {
    "학과 주체 및 연계 활동": "학과 주최 및 연계 활동",
    "동아리 내 자체활동": "동아리 자체 활동",
    "동아리 활동": "동아리 자체 활동",
    "동아리 운영 및 인수인계": "동아리 자체 활동",
    "인수인계 작성": "동아리 자체 활동",
    "학과 연계활동": "학과 주최 및 연계 활동",
    "학과 연계 활동": "학과 주최 및 연계 활동",
    "학과 활동": "학과 주최 및 연계 활동",
    "인턴십 및 대외활동": "대외활동",
    "프로젝트": "기타",
    "수업 및 학습자료": "기타"
  };
  function normCategory(value) {
    var text = String(value || "").trim();
    if (!text) return "";
    if (NEW_CATEGORIES.indexOf(text) !== -1) return text;
    return LEGACY_CATEGORY[text] || "기타";
  }
  // ===== 활동 추천: 외부 링크만 연결한다. 주소가 바뀌면 여기만 고치면 된다. =====
  var RECOMMEND_LINKS = {
    plan: "https://www.wevity.com/?c=find&s=1&gub=1&cidx=1",        // 기획/아이디어
    paper: "https://www.wevity.com/?c=find&s=1&gub=1&cidx=3",       // 논문/리포트
    video: "https://www.wevity.com/?c=find&s=1&gub=1&cidx=10",      // 영상/UCC/사진
    ad: "https://www.wevity.com/?c=find&s=1&gub=1&cidx=2",          // 광고/마케팅
    outside: "https://www.wevity.com/?c=find&s=1&gub=1&cidx=27",    // 대외활동/서포터즈
    volunteer: "https://www.wevity.com/?c=find&s=1&gub=1&cidx=89",  // 봉사활동
    job: "https://www.wevity.com/?c=find&s=1&gub=1&cidx=88",        // 취업/창업
    writing: "https://www.wevity.com/?c=find&s=1&gub=1&cidx=23",    // 문학/글/시나리오
    wind: "https://wind.gachon.ac.kr/"                              // 가천대 WIND
  };
  var RECOMMEND_FIELDS = [
    { id: "policy", chip: "정책", name: "정책·기획", links: [["기획/아이디어", "plan"], ["논문/리포트", "paper"]], words: /정책|기획|아이디어|제안|논문|연구|학술/ },
    { id: "media", chip: "홍보", name: "홍보·영상", links: [["영상/UCC/사진", "video"], ["광고/마케팅", "ad"]], words: /영상|UCC|사진|홍보|마케팅|광고|카드뉴스|SNS/i },
    { id: "outside", chip: "대외활동", name: "대외활동", links: [["대외활동/서포터즈", "outside"]] },
    { id: "volunteer", chip: "봉사", name: "봉사", links: [["봉사활동", "volunteer"]], words: /봉사/ },
    { id: "job", chip: "창업", name: "취업·창업", links: [["취업/창업", "job"]], words: /창업|취업/ },
    { id: "writing", chip: "글", name: "글·스토리", links: [["문학/글/시나리오", "writing"]], words: /(^|[^한])글(?!로벌)|시나리오|에세이|문학/ },
    { id: "campus", name: "교내 활동", links: [["가천대 WIND", "wind"]], desc: "학교 공모전, 봉사, 비교과 프로그램은 가천대 WIND에서 찾아보세요." }
  ];
  var INTEREST_KEY = "p_infinite_interest_v1";   // 관심 분야는 이 브라우저에만 저장

  // V4: LIBRARY 드롭다운과 동아리 활동 기록에 쓰는 학과 동아리 세 곳.
  var DEPT_CLUBS = [
    { clubId: "NEOUL", label: "너울" },
    { clubId: "WHY", label: "WHY NOT" },
    { clubId: "HANGOUT", label: "행아웃" }
  ];
  function clubShortLabel(clubId) {
    var hit = DEPT_CLUBS.filter(function (item) { return item.clubId === clubId; })[0];
    return hit ? hit.label : "";
  }
  // 동아리원 인증. 비밀번호 확인은 서버(join_club)에서만 하고, 여기에는 이번에 고른 동아리만 기억한다.
  var CLUB_AUTH_KEY = "p_infinite_club_gate_v1";
  function readClubAuth() {
    try {
      var data = JSON.parse(sessionStorage.getItem(CLUB_AUTH_KEY) || "null");
      if (!data || !data.clubId || data.userId !== currentUser().authorId) return null;
      return isActiveMember(data.userId, data.clubId) ? data : null;
    } catch (e) { return null; }
  }
  function clubAuthFor(clubId) {
    var data = readClubAuth();
    return data && data.clubId === clubId ? data : null;
  }

  // 경험 정리 틀: ① 활동 한눈에 ② 과정에서 부딪힌 문제 ③ 다음 사람에게
  // action = 활동 개요. 예전 기록의 difficulty(어려움)는 문제 1의 내용, lesson(배운 점)은 '배운 점'으로 보여 준다.
  var TEXT_KEYS = ["action", "summary", "myRole", "period", "output", "nextTime", "resources", "lesson"];
  var PROBLEM_TAGS = ["일정", "역할 분담", "예산", "섭외·협력", "홍보·모집", "자료 조사", "기타"];
  var PROBLEM_MAX = 3;
  var PROBLEM_FIELDS = [
    ["what", "어떤 문제였나요?", "ex. 지역 통계가 여러 사이트에 흩어져 있어 현황 조사에 2주가 걸림."],
    ["how", "어떻게 해결했나요? (안 통한 방법도 좋아요)", "ex. 군청에 전화해 담당 부서를 찾았고 자료를 메일로 받음."],
    ["result", "결과는 어땠나요?", "ex. 인구·주거 통계를 한 표로 정리해 발표 근거로 씀."]
  ];
  var AI_MISSING_HINT = "자료에 존재하지 않습니다. 직접 기재해 주세요.";
  function isAiMissingHint(value) {
    return String(value || "").trim() === AI_MISSING_HINT;
  }
  function traceComparable(value) {
    var text = String(value || "").trim();
    return isAiMissingHint(text) ? "" : text;
  }
  function answerText(record, key) {
    var value = String(record && record[key] || "").trim();
    // 이전 기록은 '어떤 활동'이 비어 있고 '상황'에만 내용이 있을 수 있다.
    if (!value && key === "action" && !Array.isArray(record && record.problems)) value = String(record && record.situation || "").trim();
    return value;
  }

  function cleanProblem(problem) {
    var p = problem || {};
    return {
      tags: (Array.isArray(p.tags) ? p.tags : []).filter(function (tag) { return PROBLEM_TAGS.indexOf(tag) !== -1; }),
      what: traceComparable(p.what), how: traceComparable(p.how), result: traceComparable(p.result)
    };
  }
  function problemsOf(record) {
    var list = record && Array.isArray(record.problems) ? record.problems.map(cleanProblem).filter(function (p) {
      return p.tags.length || p.what || p.how || p.result;
    }) : [];
    if (list.length || (record && Array.isArray(record.problems))) return list;
    var old = traceComparable(record && record.difficulty);
    return old ? [{ tags: [], what: old, how: "", result: "" }] : [];
  }
  function problemTags(record) {
    var seen = [];
    problemsOf(record).forEach(function (p) {
      p.tags.forEach(function (tag) { if (seen.indexOf(tag) === -1) seen.push(tag); });
    });
    return seen;
  }
  function textOf(record, key) {
    return traceComparable(key === "action" ? answerText(record, key) : record && record[key]);
  }
  // 검색용: 정리한 글 전체
  function storyText(record) {
    return TEXT_KEYS.map(function (key) { return textOf(record, key); }).concat(problemsOf(record).map(function (p) {
      return [p.tags.join(" "), p.what, p.how, p.result].join(" ");
    })).filter(Boolean).join(" ");
  }
  // 자료로 알아보기: [{q, a}] 최대 3개
  function cleanKeyQuestions(list) {
    return (Array.isArray(list) ? list : []).map(function (item) {
      return { q: String(item && item.q || "").trim(), a: String(item && item.a || "").trim() };
    }).filter(function (item) { return item.q && item.a; }).slice(0, 3);
  }
  function traceSnapshot(record) {
    return JSON.stringify([TEXT_KEYS.map(function (key) { return textOf(record, key); }), problemsOf(record), cleanKeyQuestions(record && record.keyQuestions)]);
  }

  var state = {
    reactions: [], reactionsMode: "ok",
    recordsMode: "ok",
    bookmarksMode: "ok",
    inquiriesMode: "ok",
    sessionMode: "ok",
    records: [],
    bookmarks: [],
    inquiries: [],
    logs: [],
    logsMode: "ok",
    questions: [],
    answers: [],
    comments: [],
    questionsMode: "ok",
    answersMode: "ok",
    commentsMode: "ok",
    knowledge: [],
    faqs: [],
    knowledgeMode: "ok",
    faqMode: "ok",
    asks: [],
    askMode: "ok",
    board: [],
    boardMode: "ok",
    members: [],
    departments: [],
    clubs: [],
    memberships: [],
    requests: [],
    roles: [],
    membersMode: "ok",
    departmentsMode: "ok",
    clubsMode: "ok",
    membershipsMode: "ok",
    requestsMode: "ok",
    rolesMode: "ok",
    userId: "",
    listMode: "grid",
    focusOnRender: false
  };

  var onceSavedId = null;
  var onceNotice = "";
  var onceRouteKey = "";
  var onceRemoved = [];
  var passportNotice = null;
  var archiveNotice = "";
  var studioNotice = null;
  var leaveTarget = "";
  var FILE_LIMIT = 8 * 1024 * 1024;

  function exampleCardSpecs() {
    return [
      {
        recordId: "X02",
        authorId: "S02",
        materialAuthor: "가상 학생 S02",
        groupId: "NEOUL",
        groupName: "너울 (정책학회)",
        title: "정책토론 준비 경험",
        year: "2026",
        category: "동아리 자체 활동",
        originalContent: "회의에서 읽을 자료의 순서와 발언 역할을 정하고 정책토론을 준비했다.",
        action: "회의에서 읽을 자료의 순서와 발언 역할을 정하고 정책토론을 준비했다.",
        difficulty: "어떤 자료를 먼저 읽어야 하는지 순서가 정해져 있지 않아 준비가 늦어졌다.",
        lesson: "토론 전에 읽을 순서와 역할을 한 장에 적어 공유하면 준비가 수월하다.",
        tags: ["토론", "동아리"],
        createdAt: "2026-04-11T09:00:00.000Z",
        updatedAt: "2026-04-12T09:00:00.000Z"
      },
      {
        recordId: "X03",
        authorId: "S03",
        materialAuthor: "가상 학생 S03",
        groupId: "WHY",
        groupName: "WHY NOT (진로학회)",
        title: "진로 행사 운영 노하우",
        year: "2025",
        category: "동아리 자체 활동",
        originalContent: "진로 행사의 준비 순서를 행사 전, 당일, 행사 후로 나눠 정리했다.",
        action: "진로 행사의 준비 순서를 행사 전, 당일, 행사 후로 나눠 정리했다.",
        difficulty: "장소, 홍보, 당일 역할이 서로 다른 메모에 흩어져 있어 확인이 어려웠다.",
        lesson: "담당자가 바뀌기 전에 순서를 세 구간으로 정리해 두면 인수인계가 쉽다.",
        tags: ["행사", "인수인계"],
        createdAt: "2025-11-02T09:00:00.000Z",
        updatedAt: "2026-01-20T09:00:00.000Z"
      }
    ];
  }

  function publishedExample(spec) {
    return {
      recordId: spec.recordId,
      authorId: spec.authorId,
      materialAuthor: spec.materialAuthor,
      groupId: spec.groupId,
      groupName: spec.groupName,
      title: spec.title,
      year: spec.year,
      category: spec.category,
      documentType: "직접 작성",
      entryMode: "direct",
      originalContent: spec.originalContent,
      source: "",
      tags: spec.tags.slice(),
      aiConsent: false,
      situation: "",
      difficulty: spec.difficulty,
      action: spec.action,
      lesson: spec.lesson,
      authorVerified: true,
      shareConsent: true,
      rightsConfirmed: true,
      fileShareConsent: false,
      visibility: "department",
      status: "approved",
      held: false,
      createdAt: spec.createdAt,
      updatedAt: spec.updatedAt
    };
  }

  function seedRecords() {
    return exampleCardSpecs().map(publishedExample);
  }

  function safeGet(key) {
    try {
      return { ok: true, value: localStorage.getItem(key) };
    } catch (err) {
      return { ok: false, error: err };
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (err) {
      return false;
    }
  }

  function readList(key, allowSeed) {
    var got = safeGet(key);
    if (!got.ok) return { items: allowSeed ? seedRecords() : [], mode: "unavailable" };
    if (got.value === null) {
      if (allowSeed) {
        var seeded = seedRecords();
        if (!safeSet(key, JSON.stringify(seeded))) {
          return { items: seeded, mode: "unavailable" };
        }
        return { items: seeded, mode: "ok" };
      }
      return { items: [], mode: "ok" };
    }
    try {
      var parsed = JSON.parse(got.value);
      if (!Array.isArray(parsed)) return { items: [], mode: "corrupt" };
      return { items: parsed, mode: "ok" };
    } catch (err) {
      return { items: [], mode: "corrupt" };
    }
  }

  function loadAll() {
    var records = readList(KEYS.records, true);
    var bookmarks = readList(KEYS.bookmarks, false);
    var inquiries = readList(KEYS.inquiries, false);
    var logs = readList(KEYS.logs, false);
    var reactions = readList(KEYS.reactions, false);
    state.reactions = reactions.items.filter(function(x) {return x && x.recordId && x.authorId;});
    state.reactionsMode = reactions.mode;
    state.records = records.items;
    state.recordsMode = records.mode;
    state.bookmarks = bookmarks.items.filter(function (item) {
      return item && typeof item.recordId === "string";
    });
    state.bookmarksMode = bookmarks.mode;
    state.inquiries = inquiries.items;
    state.inquiriesMode = inquiries.mode;
    state.logs = logs.items.filter(function (item) { return item && typeof item.logId === "string"; });
    state.logsMode = logs.mode;
    var questions = readList(KEYS.questions, false);
    var answers = readList(KEYS.answers, false);
    var comments = readList(KEYS.comments, false);
    state.questions = questions.items.filter(function (item) { return item && typeof item.questionId === "string"; });
    state.questionsMode = questions.mode;
    state.answers = answers.items.filter(function (item) { return item && typeof item.answerId === "string"; });
    state.answersMode = answers.mode;
    state.comments = comments.items.filter(function (item) { return item && typeof item.commentId === "string"; });
    state.commentsMode = comments.mode;
    var knowledge = readList(KEYS.knowledge, false);
    state.knowledge = knowledge.items.filter(function (item) { return item && typeof item.knowledgeId === "string"; });
    state.knowledgeMode = knowledge.mode;
    var faqGot = safeGet(KEYS.faq);
    if (!faqGot.ok) {
      state.faqs = [];
      state.faqMode = "unavailable";
    } else if (faqGot.value === null) {
      var seededFaqs = seedFaqs();
      state.faqs = seededFaqs;
      state.faqMode = safeSet(KEYS.faq, JSON.stringify(seededFaqs)) ? "ok" : "unavailable";
    } else {
      try {
        var parsedFaqs = JSON.parse(faqGot.value);
        if (!Array.isArray(parsedFaqs)) {
          state.faqs = [];
          state.faqMode = "corrupt";
        } else {
          state.faqs = parsedFaqs.filter(function (item) { return item && typeof item.faqId === "string"; });
          state.faqMode = "ok";
          var faqPatched = false;
          state.faqs.forEach(function (item) {
            if (item.question === "작성 중인 기록은 어디에서 확인하나요?" && item.answer.indexOf("내 기록") !== -1) {
              item.answer = "MY ARCHIVE의 작성 중 필터에서 확인하고 이어 작성할 수 있습니다.";
              faqPatched = true;
            }
            if (item.question === "다른 학생의 경험카드를 저장할 수 있나요?" && item.answer.indexOf("저장한 카드") !== -1) {
              item.answer = "열람할 수 있는 카드에는 저장 표시를 남길 수 있습니다. 기록 관리는 MY ARCHIVE의 동아리 활동 기록에서 합니다.";
              faqPatched = true;
            }
          });
          if (ensureExtraFaqs(state.faqs)) faqPatched = true;
          if (faqPatched) safeSet(KEYS.faq, JSON.stringify(state.faqs));
        }
      } catch (err) {
        state.faqs = [];
        state.faqMode = "corrupt";
      }
    }
    var asks = readList(KEYS.ask, false);
    state.asks = asks.items.filter(function (item) {
      return item && typeof item.conversationId === "string" && typeof item.userId === "string";
    });
    state.askMode = asks.mode;
    loadMembershipStores();
    ensureExampleCards();

    var session = safeGet(KEYS.session);
    if (!session.ok) {
      state.sessionMode = "unavailable";
      state.userId = "";
    } else if (session.value === null) {
      state.userId = "";
      state.sessionMode = "ok";
    } else {
      try {
        var parsedSession = JSON.parse(session.value);
        var authorId = parsedSession && typeof parsedSession.authorId === "string" ? parsedSession.authorId : "";
        state.userId = authorId && findMember(authorId) ? authorId : "";
        state.sessionMode = "ok";
      } catch (err) {
        state.userId = "";
        state.sessionMode = "corrupt";
      }
    }
    showBanner();
  }

  function showBanner() {
    var banner = document.getElementById("storage-banner");
    var unavailable = [state.recordsMode, state.bookmarksMode, state.inquiriesMode, state.sessionMode, state.logsMode, state.questionsMode, state.answersMode, state.commentsMode, state.knowledgeMode, state.faqMode, state.askMode, state.membersMode, state.departmentsMode, state.clubsMode, state.membershipsMode, state.requestsMode, state.rolesMode]
      .some(function (mode) { return mode === "unavailable"; });
    var corrupt = [];
    if (state.recordsMode === "corrupt") corrupt.push("경험 기록");
    if (state.bookmarksMode === "corrupt") corrupt.push("북마크");
    if (state.inquiriesMode === "corrupt") corrupt.push("문의");
    if (state.sessionMode === "corrupt") corrupt.push("사용자");
    if (state.logsMode === "corrupt") corrupt.push("운영기록");
    if (state.questionsMode === "corrupt") corrupt.push("질문");
    if (state.answersMode === "corrupt") corrupt.push("답변");
    if (state.commentsMode === "corrupt") corrupt.push("댓글");
    if (state.knowledgeMode === "corrupt") corrupt.push("지식자료");
    if (state.faqMode === "corrupt") corrupt.push("FAQ");
    if (state.askMode === "corrupt") corrupt.push("ASK PIP 질문 기록");
    if (state.membersMode === "corrupt") corrupt.push("회원");
    if (state.clubsMode === "corrupt") corrupt.push("동아리");
    if (state.membershipsMode === "corrupt") corrupt.push("동아리 소속");
    if (unavailable) {
      banner.hidden = false;
      banner.textContent = "이 브라우저 저장소를 사용할 수 없습니다. 새로고침하면 이번 입력이 사라집니다.";
      return;
    }
    if (corrupt.length) {
      banner.hidden = false;
      banner.textContent = corrupt.join(", ") + " 저장소를 읽지 못했습니다. 기존 데이터는 덮어쓰지 않았습니다.";
      return;
    }
    banner.hidden = true;
  }

  function currentUser() {
    var member = findMember(state.userId);
    if (!member) {
      return { authorId: "", displayName: "방문자", role: "guest", accountStatus: "guest", groupId: "", groupName: "", duty: "" };
    }
    var clubs = activeClubs(member.userId);
    var primary = clubs[0] || null;
    return {
      authorId: member.userId,
      displayName: member.displayName,
      role: member.role,
      accountStatus: member.accountStatus,
      groupId: primary ? primary.clubId : "",
      groupName: primary ? primary.name : (member.duty || ""),
      duty: member.duty || ""
    };
  }

  function isAdmin(user) {
    user = user || currentUser();
    return user.role === "admin" && user.accountStatus === "active";
  }

  // 지도교수(supervisor): 관리자가 보는 화면은 함께 보지만, 쓰기·처리는 하지 못한다.
  function isSupervisor(user) {
    user = user || currentUser();
    return user.role === "supervisor" && user.accountStatus === "active";
  }
  // 관리자 또는 지도교수 (볼 수 있는 범위가 같은 계정)
  function isStaff(user) {
    return isAdmin(user) || isSupervisor(user);
  }
  function staffName() { return isSupervisor() ? "지도교수" : "관리자"; }

  function canUseService(user) {
    user = user || currentUser();
    return !!user.authorId && user.accountStatus === "active" && user.role !== "guest";
  }

  function canRecord(user) {
    user = user || currentUser();
    return user.accountStatus === "active" && user.role === "student";
  }

  // 회원가입에서 '아니요'를 고른 계정. 작성 화면의 동아리 비밀번호로는 동아리원이 되지 않는다.
  function isNonClubAccount(user) {
    if (!cloud.on || !cloud.user) return false;
    user = user || currentUser();
    if (!user.authorId || user.role !== "student") return false;
    var kind = cloud.profile && cloud.profile.member_kind;
    if (kind === "club") return false;
    if (kind === "guest") return true;
    if (((cloud.user.user_metadata || {}).onboarding) !== "done") return false;
    return !state.memberships.some(function (item) {
      return item.userId === user.authorId && item.status === "active";
    });
  }

  function affiliationText(user) {
    user = user || currentUser();
    if (isNonClubAccount(user)) return "비동아리원";
    var names = activeClubs(user.authorId).map(function (club) { return club.name; }).filter(Boolean);
    if (names.length) return names.join(", ");
    if (user.role === "admin") return "운영 관리자";
    if (user.role === "supervisor") return "지도교수";
    return "소속 없음";
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function fieldText(value) {
    var text = String(value || "").trim();
    return text ? text : "미기록";
  }

  // 경험카드에 보이는 문장만 개조식(~함)으로 맞춘다. 입력칸의 원문은 바꾸지 않는다.
  document.addEventListener("input", function (event) {
    var t = event.target;
    if (!t || !t.id || t.id.indexOf("trace-q-") !== 0) return;
    var note = document.getElementById("trace-missing-" + t.id.slice(8));
    if (note && t.value.trim()) note.hidden = true;
  });

  function cardPhrase(value) {
    return String(value || "")
      .replace(/ 거예요| 거에요/g, " 것임")
      .replace(/하였어요/g, "함")
      .replace(/했어요/g, "함")
      .replace(/되었습니다/g, "됨")
      .replace(/됐습니다/g, "됨")
      .replace(/되었어요/g, "됨")
      .replace(/됐어요/g, "됨")
      .replace(/였어요/g, "이었음")
      .replace(/었어요/g, "었음")
      .replace(/았어요/g, "았음")
      .replace(/해요/g, "함")
      .replace(/돼요/g, "됨")
      .replace(/이에요/g, "임")
      .replace(/예요/g, "임");
  }

  function storyRow(label, value) {
    var text = traceComparable(value);
    return text ? '<div class="story-row"><strong>' + esc(label) + "</strong><p>" + esc(cardPhrase(text)) + "</p></div>" : "";
  }
  // 상세·미리보기·승인 화면이 같은 ①②③ 구조를 쓴다.
  function storyHtml(record, head) {
    function section(title, body) {
      return '<section class="detail-section qa-block exp-story"><' + head + ' class="qa-label">' + title + "</" + head + ">" +
        (body || '<p class="muted">미작성</p>') + "</section>";
    }
    var first = storyRow("활동 개요", answerText(record, "action")) + storyRow("자료 핵심 요약", record.summary) +
      storyRow("내 역할", record.myRole) + storyRow("기간·인원", record.period) + storyRow("결과물·성과", record.output);
    var second = problemsOf(record).map(function (p) {
      return '<div class="story-problem">' + (p.tags.length ? '<p class="story-tags">' + p.tags.map(function (tag) {
        return '<span class="chip">' + esc(tag) + "</span>";
      }).join("") + "</p>" : "") + storyRow("어떤 문제", p.what) + storyRow("어떻게 해결", p.how) + storyRow("결과", p.result) + "</div>";
    }).join("");
    var third = storyRow("다시 한다면", record.nextTime) + storyRow("배운 점", record.lesson) + storyRow("도움 된 자료·도구·연락처", record.resources);
    var qa = cleanKeyQuestions(record.keyQuestions).map(function (item) {
      return '<div class="story-qa"><p class="story-q">Q. ' + esc(item.q) + "</p><p>" + esc(cardPhrase(item.a)) + "</p></div>";
    }).join("");
    return section("① 활동 개요", first) + section("② 문제와 해결", second) + section("③ 다음 사람을 위한 조언", third) +
      (qa ? section("자료로 알아보기", qa) : "");
  }

  function formatDate(iso) {
    var date = new Date(iso);
    if (!iso || Number.isNaN(date.getTime())) return "미기록";
    return new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium" }).format(date);
  }

  function isClubActivityRecord(record) {
    return !!(record && clubShortLabel(record.groupId));
  }

  function isLibraryVisible(record) {
    if (!isClubActivityRecord(record) || record.held === true) return false;
    return record.visibility === "department" &&
      record.status === "approved" &&
      record.shareConsent === true &&
      record.authorVerified === true;
  }

  // 관리자가 공개를 중단한 기록: 작성자가 다시 공개하면 동아리 공개여도 검토를 거친다. (서버는 07_update.sql이 강제)
  function heldByAdmin(record) {
    return !!record && (record.needsReview === true || record.reviewAction === "unpublish");
  }
  function isClubShared(record) {
    return isClubActivityRecord(record) && record.visibility === "club" && record.status === "approved" &&
      record.shareConsent === true && record.authorVerified === true;
  }
  function canUnpublish(record) { return !!record && (isLibraryVisible(record) || isClubShared(record)); }
  function sharedRecords() {
    return state.records.filter(canUnpublish).sort(function (a, b) {
      return String(b.updatedAt).localeCompare(String(a.updatedAt));
    });
  }
  function shareScopeLabel(record) {
    return record.visibility === "club" ? (recordGroupLabel(record) || "동아리") + " 동아리 공개" : "학과 전체 공개";
  }

  function canView(record, user) {
    user = user || currentUser();
    if (!isClubActivityRecord(record)) return false;
    // V4: 학과 공개가 승인된 경험카드는 로그인하지 않아도 열람할 수 있다.
    if (!user.authorId && isLibraryVisible(record)) return true;
    if (!canUseService(user)) return false;
    if (record.held === true) return record.authorId === user.authorId;
    if (record.authorId === user.authorId) return true;
    if (record.shareConsent !== true || record.authorVerified !== true || record.status !== "approved") return false;
    if (record.visibility === "department") return canUseService(user);
    // 관리자·지도교수는 동아리 공개 카드도 열어 본다.
    if (record.visibility === "club") return isStaff(user) || isActiveMember(user.authorId, record.groupId);
    return false;
  }

  function publicRecords() {
    return state.records.filter(isLibraryVisible).sort(function (a, b) {
      return String(b.updatedAt).localeCompare(String(a.updatedAt));
    });
  }

  // 라이브러리 열람: 학과 승인 카드는 모두, 동아리 공개 카드는 그 동아리 소속 계정만.
  function libraryRecords() {
    var user = currentUser();
    return state.records.filter(function (record) {
      if (!isClubActivityRecord(record) || record.held === true) return false;
      if (isLibraryVisible(record)) return true;
      // 관리자·지도교수: 모든 동아리의 '동아리 공개(승인됨)' 카드도 본다.
      if (isStaff(user)) {
        return record.visibility === "club" && record.status === "approved" &&
          record.shareConsent === true && record.authorVerified === true;
      }
      return record.visibility === "club" &&
        record.status === "approved" &&
        record.shareConsent === true &&
        record.authorVerified === true &&
        !!user.authorId &&
        isActiveMember(user.authorId, record.groupId);
    }).sort(function (a, b) {
      return String(b.updatedAt).localeCompare(String(a.updatedAt));
    });
  }

  function findRecord(id) {
    return state.records.filter(function (record) { return record.recordId === id; })[0] || null;
  }

  function isBookmarked(id) {
    var me = currentUser().authorId;
    return state.bookmarks.some(function (item) {
      return item.recordId === id && item.authorId === me;
    });
  }

  function nextRecordId() {
    // 실서비스: 여러 사람이 동시에 기록하므로 겹치지 않는 번호를 만든다.
    if (cloud.on) return "X" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
    var max = 3;
    state.records.forEach(function (record) {
      var match = /^X(\d+)$/.exec(record.recordId || "");
      if (match) max = Math.max(max, parseInt(match[1], 10));
    });
    return "X" + String(max + 1).padStart(2, "0");
  }

  function nextInquiryId() {
    var max = 0;
    state.inquiries.forEach(function (item) {
      var match = /^Q(\d+)$/.exec(item && item.inquiryId || "");
      if (match) max = Math.max(max, parseInt(match[1], 10));
    });
    return "Q" + String(max + 1).padStart(2, "0");
  }

  function persistRecords() {
    if (cloud.on) return cloudSyncRecords();
    if (state.recordsMode !== "ok") return false;
    var wrote = safeSet(KEYS.records, JSON.stringify(state.records));
    if (!wrote) state.recordsMode = "unavailable";
    showBanner();
    return wrote;
  }

  function persistLogs() {
    if (cloud.on) return cloudSyncLogs();
    if (state.logsMode !== "ok") return false;
    var wrote = safeSet(KEYS.logs, JSON.stringify(state.logs));
    if (!wrote) state.logsMode = "unavailable";
    showBanner();
    return wrote;
  }

  function publicationActive(record) {
    return record.authorVerified === true ||
      record.shareConsent === true ||
      record.visibility !== "private" ||
      record.status === "pending" ||
      record.status === "approved" ||
      record.status === "returned";
  }

  function applyReset(record) {
    record.authorVerified = false;
    record.shareConsent = false;
    record.visibility = "private";
    record.status = "draft";
    record.rightsConfirmed = false;
    record.fileShareConsent = false;
    record.passportDraft = null;
    record.reviewAction = "";
    delete record.held;
  }

  function cloneRecord(record) {
    return JSON.parse(JSON.stringify(record));
  }

  function restoreRecord(record, snap) {
    Object.keys(record).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(snap, key)) delete record[key];
    });
    Object.keys(snap).forEach(function (key) { record[key] = snap[key]; });
  }

  function phaseLabel(record) {
    if (record.held === true) return "비공개 보관";
    if (record.reviewAction === "unpublish") return "공개 중단";
    if (record.status === "returned") return "수정 요청";
    if (record.visibility === "department" && record.status === "approved" && record.shareConsent === true && record.authorVerified === true) return "학과 공개 완료";
    if (record.visibility === "department" && record.status === "pending" && record.shareConsent === true && record.authorVerified === true) return "학과 공개 검토 대기";
    if (record.visibility === "club" && record.status === "pending" && record.shareConsent === true && record.authorVerified === true) return "동아리 공개 검토 대기";
    if (record.visibility === "club" && record.status === "approved" && record.shareConsent === true && record.authorVerified === true) return "동아리 공유";
    if (record.authorVerified === true && record.visibility === "private" && record.shareConsent !== true) return "나만 보기";
    return "작성 중";
  }

  function shareOpen(record) {
    return record.visibility !== "private" || record.shareConsent === true;
  }

  function onceHref(record) {
    return "#/once?id=" + encodeURIComponent(record.recordId) + "&mode=direct";
  }

  function resolveGroup() {
    var route = parseRoute();
    var user = currentUser();
    var existing = findRecord(route.params.get("id") || "");
    if (existing && existing.authorId === user.authorId) {
      return { groupId: existing.groupId || "", groupName: existing.groupName || "" };
    }
    if (route.params.get("scope") === "club") {
      var club = findClub(route.params.get("club") || "");
      if (club && isActiveMember(user.authorId, club.clubId)) {
        return { groupId: club.clubId, groupName: club.name };
      }
    }
    return { groupId: "", groupName: "" };
  }

  function recordGroupLabel(record) {
    var short = record ? clubShortLabel(record.groupId) : "";
    if (short) return short;
    return record && record.groupName || "";
  }

  function groupFieldText() {
    var group = resolveGroup();
    return group.groupId ? group.groupName : "소속 미기록";
  }

  function stepperHtml(active, id) {
    var items = [
      { n: 1, label: "활동 등록", href: id ? "#/once?id=" + encodeURIComponent(id) : "" },
      { n: 2, label: "경험 정리", href: id ? "#/trace?id=" + encodeURIComponent(id) : "" },
      { n: 3, label: "확인 및 공유", href: id ? "#/passport?id=" + encodeURIComponent(id) : "" }
    ];
    return '<nav class="stepper" aria-label="기록 단계">' + items.map(function (item, index) {
      var cls = item.n === active ? "is-current" : (item.n < active ? "is-done" : "");
      var text = (item.n < active ? "✓ " : item.n + " ") + item.label;
      var node = item.href && item.n !== active
        ? '<a class="step ' + cls + '" href="' + item.href + '">' + text + "</a>"
        : '<span class="step ' + cls + '"' + (item.n === active ? ' aria-current="step"' : "") + ">" + text + "</span>";
      return node + (index < items.length - 1 ? '<span class="step-line" aria-hidden="true"></span>' : "");
    }).join("") + "</nav>";
  }

  function openFileDb() {
    if (!window.indexedDB) return Promise.reject(new Error("indexedDB 없음"));
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open("p_infinite_files_v1", 1);
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains("files")) req.result.createObjectStore("files");
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function idbPut(key, value) {
    return openFileDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction("files", "readwrite");
        tx.objectStore("files").put(value, key);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function idbGet(key) {
    return openFileDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction("files", "readonly");
        var req = tx.objectStore("files").get(key);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function deleteStoredFile(recordId, fileId) {
    if (cloud.on && cloud.user && String(recordId).indexOf("qa:") !== 0) {
      return cloud.client.storage.from("attachments").remove([cloud.user.id + "/" + recordId + "/" + fileId])
        .then(function (res) { return !res.error; }).catch(function () { return false; });
    }
    return openFileDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction("files", "readwrite");
        tx.objectStore("files").delete(recordId + ":" + fileId);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      });
    }).catch(function () { return false; });
  }

  function storeAttachment(recordId, file) {
    var fileId = "F" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    var meta = {
      fileId: fileId,
      name: file.name,
      mime: file.type || "application/octet-stream",
      size: file.size,
      stored: false
    };
    if (file.size > FILE_LIMIT) {
      meta.note = "8MB를 넘어 보관하지 않았습니다.";
      return Promise.resolve(meta);
    }
    if (cloud.on && cloud.user) {
      // 실서비스: 첨부파일은 Supabase Storage(비공개 보관함)에 {내 id}/{기록 id}/{파일 id} 경로로 올린다.
      var path = cloud.user.id + "/" + recordId + "/" + fileId;
      return cloud.client.storage.from("attachments").upload(path, file, { contentType: meta.mime, upsert: false }).then(function (res) {
        if (res.error) throw res.error;
        meta.stored = true;
        meta.path = path;
        return meta;
      }).catch(function () {
        meta.note = "서버에 파일을 올리지 못했습니다.";
        return meta;
      });
    }
    return idbPut(recordId + ":" + fileId, { name: file.name, mime: meta.mime, blob: file }).then(function () {
      meta.stored = true;
      return meta;
    }).catch(function () {
      meta.note = "이 브라우저에 보관하지 못했습니다.";
      return meta;
    });
  }

  function openStoredFile(recordId, fileId, noteId) {
    var note = document.getElementById(noteId || "once-alert") || document.getElementById("once-alert");
    if (cloud.on) { cloudOpenFile(recordId, fileId, note); return; }
    idbGet(recordId + ":" + fileId).then(function (data) {
      if (!data || !data.blob) {
        note.hidden = false;
        note.textContent = "보관한 파일을 찾지 못했습니다.";
        return;
      }
      var url = URL.createObjectURL(data.blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = data.name || "file";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }).catch(function () {
      note.hidden = false;
      note.textContent = "보관한 파일을 열지 못했습니다.";
    });
  }

  function bookmarkIcon(on) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 H17 V20 L12 16 L7 20 Z" fill="' +
      (on ? "#292929" : "none") + '" stroke="#292929" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  }

  function thumbIcon(on) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h3v10H4z M7 10l3.6-6.2c.3-.5.8-.8 1.4-.8 1 0 1.8.9 1.6 1.9L13 9h5.3c1.3 0 2.2 1.2 1.9 2.4l-1.6 6.4c-.2.7-.9 1.2-1.6 1.2H7z" fill="' +
      (on ? "#292929" : "none") + '" stroke="#292929" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  }
  function reactionVisible(r){return !!(r && !r.held && r.status==="approved" && r.shareConsent===true && r.authorVerified===true && (r.visibility==="department" || r.visibility==="club") && canView(r));}
  function reactionCount(r){return new Set(state.reactions.filter(function(x){return x.recordId===r.recordId;}).map(function(x){return x.authorId;})).size;}
  // V4: 도움이 됐어요와 북마크는 같은 모양의 버튼으로 나란히 둔다. withText는 상세 화면용.
  function reactionHtml(r, withText){
    if(!reactionVisible(r))return "";
    var count=reactionCount(r),me=currentUser().authorId;
    var on=!!me&&state.reactions.some(function(x){return x.recordId===r.recordId&&x.authorId===me;});
    var own=!!me&&r.authorId===me;
    return '<button type="button" class="act-btn" data-reaction="'+esc(r.recordId)+'" aria-pressed="'+on+'" aria-label="도움이 됐어요 '+count+'명'+(me?"":" (로그인 필요)")+'" title="'+(own?"내 기록에는 누를 수 없어요":"도움이 됐어요")+'"'+(own?' disabled':'')+'>'+thumbIcon(on)+(withText?'<span>도움이 됐어요</span>':'')+'<span class="act-count">'+count+'</span></button>';
  }
  function bookmarkHtml(record, withText) {
    var saved = isBookmarked(record.recordId);
    var me = currentUser().authorId;
    return '<button type="button" class="act-btn" data-bookmark="' + esc(record.recordId) + '" aria-pressed="' + (saved ? "true" : "false") + '" aria-label="' +
      (saved ? "저장 취소" : "경험카드 저장") + (me ? "" : " (로그인 필요)") + '" title="' + (saved ? "저장 취소" : "저장") + '">' + bookmarkIcon(saved) + (withText ? "<span>" + (saved ? "저장됨" : "저장") + "</span>" : "") + "</button>";
  }
  function cardActionsHtml(record, withText) {
    if (isAdmin()) return "";
    return '<div class="card-actions">' + reactionHtml(record, withText) + bookmarkHtml(record, withText) + "</div>";
  }
  function toggleReaction(id){
    if(needLogin())return;
    if(isAdmin()){window.alert("관리자 계정은 도움이 됐어요를 누를 수 없어요.");return;}
    var r=findRecord(id),me=currentUser().authorId;
    if(!canUseService()||!reactionVisible(r)||r.authorId===me||state.reactionsMode!=="ok")return;
    var before=state.reactions.slice(),on=before.some(function(x){return x.recordId===id&&x.authorId===me;});
    state.reactions=on?before.filter(function(x){return !(x.recordId===id&&x.authorId===me);}):before.concat([{recordId:id,authorId:me,createdAt:new Date().toISOString()}]);
    if(cloud.on){cloudToggleReaction(id,!on,before);render();return;}
    if(!safeSet(KEYS.reactions,JSON.stringify(state.reactions))){state.reactions=before;window.alert("반응을 저장하지 못했습니다.");return;}
    render();
  }
  // 로그인이 필요한 기능을 비로그인 상태에서 누르면 로그인 화면으로 보낸다.
  function needLogin() {
    if (currentUser().authorId) return false;
    location.hash = "#/login?next=" + encodeURIComponent(location.hash || "#/");
    return true;
  }
  function authorLabel(record) {
    var anon = !!(record && record.anonymous === true && record.visibility !== "private");
    if (anon && !isAdmin()) return "익명";          // 관리자는 검토를 위해 볼 수 있다
    var name = String(record && record.materialAuthor || "").trim();
    var member = findMember(record && record.authorId);
    var shown = name || (member ? member.displayName : "작성자 미기록");
    return anon ? shown + " (익명 공개)" : shown;
  }
  // 동아리 배지: 너울 연파랑, WHY NOT 연노랑, 행아웃 연초록
  function clubBadge(record) {
    var label = recordGroupLabel(record) || "소속 미기록";
    var id = clubShortLabel(record && record.groupId) ? record.groupId : "";
    return '<span class="club-badge' + (id ? " club-" + esc(id) : "") + '">' + esc(label) + "</span>";
  }
  // 동아리 · 작성자 · 연도 (익명이면 작성자 자리에 '익명')
  function metaLine(record) {
    return esc([recordGroupLabel(record) || "소속 미기록", authorLabel(record), record.year || "연도 미기록"].join(" · "));
  }
  function firstSentence(text) {
    var value = String(text || "").trim();
    var hit = value.match(/[.!?。](?=\s+(?!\d)|$)|\n/);
    return hit ? value.slice(0, hit.index + (hit[0] === "\n" ? 0 : 1)).trim() : value;
  }
  // 예전 기록(문제 목록과 '다시 한다면'이 없는 기록)은 활동 / 어려움 / 배운 점으로 보여 준다.
  function isLegacyStory(record) {
    return !Array.isArray(record.problems) && !textOf(record, "nextTime");
  }
  function cardRowsHtml(record) {
    var legacy = isLegacyStory(record);
    var next = textOf(record, "nextTime");
    var lesson = textOf(record, "lesson");
    var problem = problemsOf(record)[0] || { what: "", how: "" };
    var trouble = problem.what ? esc(cardPhrase(problem.what)) : "";
    if (problem.how) trouble += (trouble ? ' <b class="xc-arrow">→</b> ' : "") + esc(cardPhrase(problem.how));
    function row(label, html) {
      return html ? '<div class="xc-row"><span class="xc-pill">' + label + "</span><p>" + html + "</p></div>" : "";
    }
    var overview = textOf(record, "action") || textOf(record, "summary");
    var rows = row("활동", overview ? esc(cardPhrase(overview)) : "") +
      row(legacy ? "어려움" : "문제·해결", trouble) +
      row(next ? "조언" : "배운 점", next || lesson ? esc(cardPhrase(next || lesson)) : "");
    return rows ? '<div class="xc-rows">' + rows + "</div>" : "";
  }
  function cardHtml(record) {
    var meta = [recordGroupLabel(record) || "소속 미기록", authorLabel(record), record.year || "연도 미기록", textOf(record, "myRole")].filter(Boolean).join(" · ");
    var actions = isAdmin() ? "" : '<div class="card-actions">' + reactionHtml(record, false) + bookmarkHtml(record, true) + "</div>";
    return '<article class="exp-card xc" data-card-link="' + esc(record.recordId) + '">' +
      '<a class="exp-tab xc-pill" href="' + libraryQuery(new URLSearchParams(), { cat: [normCategory(record.category) || "기타"] }) + '">' + esc(categoryLabel(record)) + "</a>" +
      '<a class="exp-title" href="#/card/' + esc(record.recordId) + '">' + esc(record.title) + "</a>" +
      '<p class="exp-meta" title="' + esc(meta) + '">' + esc(meta) + "</p>" +
      cardRowsHtml(record) +
      (actions ? '<div class="exp-foot">' + actions + "</div>" : "") + "</article>";
  }

  function renderCards(target, records, emptyText) {
    if (!target) return;
    if (!records.length) {
      target.innerHTML = '<p class="empty">' + esc(emptyText) + "</p>";
      return;
    }
    target.innerHTML = records.map(cardHtml).join("");
  }

  function parseRoute(hash) {
    var raw = (hash || location.hash || "#/").replace(/^#/, "");
    if (!raw || raw === "/") raw = "/";
    var cut = raw.indexOf("?");
    var path = cut === -1 ? raw : raw.slice(0, cut);
    var params = new URLSearchParams(cut === -1 ? "" : raw.slice(cut + 1));
    if (path.charAt(0) !== "/") path = "/" + path;
    var view = "home";
    var nav = "";
    var title = "홈";
    var section = "";
    if (path === "/" || path === "/home") {
      view = "home"; nav = "home"; title = "홈";
    } else if (path === "/recommend") {
      view = "recommend"; nav = "recommend"; title = "활동 추천";
    } else if (path === "/about") {
      view = "about"; nav = "about"; title = "서비스 소개";
    } else if (path === "/library") {
      view = "library"; nav = "library"; title = "Library";
    } else if (path === "/library/search") {
      view = "results"; nav = "library"; title = "라이브러리 검색";
    } else if (path.indexOf("/card/") === 0) {
      view = "detail"; nav = "library"; title = "경험카드";
    } else if (path === "/record") {
      view = "record"; nav = "record"; title = "기록";
    } else if (path === "/once") {
      view = "once"; nav = "record"; title = "활동자료 등록";
    } else if (path === "/trace") {
      view = "trace"; nav = "record"; title = "경험 정리";
    } else if (path === "/passport") {
      view = "passport"; nav = "record"; title = "공개 상태";
    } else if (path === "/archive") {
      view = "archive"; title = "My Archive";
    } else if (path === "/faq") {
      view = "faq"; nav = "ask"; title = "이용 안내";
    } else if (path === "/qa" || path === "/qa/new" || path === "/qa/edit" || path.indexOf("/qa/q/") === 0) {
      view = "qa"; nav = "ask"; title = "Q&A";
    } else if (path === "/ask") {
      view = "ask"; nav = "ask"; title = "Ask PIP";
    } else if (path.indexOf("/knowledge/") === 0) {
      view = "knowledge"; nav = "ask"; title = "지식자료";
    } else if (path === "/login" || path === "/join" || path === "/verify" || path === "/pending" || path === "/reset" || path === "/approved" || path === "/logout" || path === "/demo") {
      view = "auth";
      title = path === "/join" ? "회원가입" : path === "/demo" ? "DEMO LOGIN" : "로그인";
      section = path.slice(1);
    } else if (path === "/profile") {
      view = "profile"; title = "나의 계정";
    } else if (path === "/clubs" || path === "/clubs/manage" || path === "/clubs/materials") {
      view = "clubs"; title = "My Clubs";
    } else if (path === "/faculty") {
      view = "faculty"; title = "운영 현황";
    } else if (path === "/studio" || path.indexOf("/studio/") === 0) {
      view = "studio";
      nav = "studio";
      title = "PIP STUDIO";
      section = path === "/studio" ? "home" : (path.split("/")[2] || "home");
    } else if (path === "/privacy") {
      view = "privacy"; title = "개인정보 보호 안내";
    }
    return { path: path, params: params, view: view, nav: nav, title: title, section: section, auth: view === "auth" ? section : "" };
  }

  function activateView(name) {
    document.querySelectorAll(".view").forEach(function (view) {
      view.hidden = view.id !== "view-" + name;
    });
  }

  function updateNav(nav) {
    document.querySelectorAll("#site-nav a[data-nav], #nav-ask").forEach(function (link) {
      if (link.getAttribute("data-nav") === nav && nav) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    var libBtn = document.getElementById("nav-library-btn");
    if (libBtn) libBtn.classList.toggle("is-current", nav === "library");
    var route = parseRoute();
    var club = route.view === "results" ? (route.params.get("club") || "") : "";
    var libraryAll = route.view === "results" && !route.params.toString();
    document.querySelectorAll("#nav-library-menu a").forEach(function (link) {
      var id = link.getAttribute("data-club");
      var on = id ? id === club : libraryAll;
      if (on) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function userSwitchHtml(user) {
    function rows(list) {
      return list.map(function (item) {
        var on = item.authorId === user.authorId;
        return '<button type="button" data-user="' + item.authorId + '"' +
          (on ? ' aria-current="true"' : "") + ">" + item.authorId + " · " + esc(item.groupName) + "</button>";
      }).join("");
    }
    return '<p class="menu-label">학생</p>' +
      rows(USERS.filter(function (item) { return item.role !== "admin"; })) +
      '<p class="menu-label">가상 관리자</p>' +
      rows(USERS.filter(function (item) { return item.role === "admin"; }));
  }

  function memberTypeText(user) {
    var dept = "행정학과";
    var found = state.departments.filter(function (item) { return item.departmentId === "D01"; })[0];
    if (found && found.name) dept = found.name;
    var kind = roleLabel(user.role);
    if (user.role === "preview") kind = "발표용 체험";
    if (user.role === "student" && state.memberships.some(function (item) {
      return item.userId === user.authorId && item.status === "active" && item.role === "leader" && isClubOpen(item.clubId);
    })) kind = "학생 · 동아리 대표";
    return dept + " · " + kind;
  }

  function updateUserUi() {
    var user = currentUser();
    var admin = isStaff(user);   // 관리자·지도교수: PIP STUDIO 메뉴를 본다
    var active = canUseService(user);
    var loggedIn = !!user.authorId;
    var whoText = loggedIn ? user.displayName : "방문자";
    document.getElementById("current-user").textContent = loggedIn ? user.displayName : "방문자";
    var demoMenu = document.querySelector(".demo-menu");
    if (demoMenu) demoMenu.hidden = cloud.on;
    document.getElementById("menu-user").textContent = whoText;
    var meta = document.getElementById("menu-meta");
    if (meta) meta.textContent = loggedIn ? memberTypeText(user) : "";
    var profileBox = document.getElementById("profile-box");
    var navLogin = document.getElementById("nav-login");
    if (profileBox) profileBox.hidden = !loggedIn;
    if (navLogin) navLogin.hidden = loggedIn;
    var archiveLink = document.getElementById("menu-archive");
    if (archiveLink) archiveLink.hidden = !(active && (user.role === "student" || isSupervisor(user)));
    var facultyLink = document.getElementById("menu-faculty");
    if (facultyLink) facultyLink.hidden = !(active && user.role === "professor");
    var footerStudio = document.getElementById("footer-studio");
    if (footerStudio) footerStudio.hidden = true;
    var navStudio = document.getElementById("nav-studio");
    if (navStudio) navStudio.hidden = !admin;
    var navRecommend = document.querySelector('[data-nav="recommend"]');
    if (navRecommend) navRecommend.hidden = admin;
    var studioCount = document.getElementById("studio-nav-count");
    if (studioCount) {
      var waiting = reviewQueue().length;
      studioCount.hidden = !admin || waiting < 1;
      studioCount.textContent = String(waiting);
    }
  }

  function closeLibraryMenu() {
    var menu = document.getElementById("nav-library-menu");
    var btn = document.getElementById("nav-library-btn");
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function closeMenus() {
    closeLibraryMenu();
    document.getElementById("profile-menu").hidden = true;
    document.querySelector(".demo-menu").open = false;
    document.getElementById("profile-btn").setAttribute("aria-expanded", "false");
    document.getElementById("site-nav").classList.remove("is-open");
    document.getElementById("nav-toggle").setAttribute("aria-expanded", "false");
  }

  function keywordFields(record) {
    var text = String(record.title || "") + " " + answerText(record, "action");
    return RECOMMEND_FIELDS.filter(function (field) { return field.words && field.words.test(text); })
      .map(function (field) { return field.id; });
  }
  function fieldsForRecord(record) {
    var category = normCategory(record.category);
    if (category === "대외활동") return ["outside"];
    if (category === "동아리 자체 활동" || category === "학과 주최 및 연계 활동") return ["campus"];
    var hits = keywordFields(record);
    if (!hits.length && category === "공모전") hits = ["policy"];
    return hits;
  }
  function readInterests() {
    try {
      var list = JSON.parse(window.localStorage.getItem(INTEREST_KEY));
      return Array.isArray(list) ? list : null;
    } catch (err) { return null; }
  }
  function writeInterests(list) {
    try {
      if (list) window.localStorage.setItem(INTEREST_KEY, JSON.stringify(list));
      else window.localStorage.removeItem(INTEREST_KEY);
    } catch (err) { /* 저장할 수 없으면 이번 화면에만 반영 */ }
  }
  var interestNow = null;   // 저장이 막힌 브라우저에서도 칩이 동작하도록
  function outLink(key, label) {
    return '<a class="btn btn-line" href="' + esc(RECOMMEND_LINKS[key]) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + ' <span aria-hidden="true">↗</span></a>';
  }
  function recommendState() {
    var logged = !!currentUser().authorId;
    var mine = logged ? ownRecords().filter(isClubActivityRecord) : [];
    var saved = logged ? (readInterests() || interestNow) : null;
    var auto = [];
    mine.forEach(function (record) {
      fieldsForRecord(record).forEach(function (id) { if (auto.indexOf(id) === -1) auto.push(id); });
    });
    return { logged: logged, hasCards: mine.length > 0, saved: saved, picked: saved || auto };
  }
  function renderRecommend() {
    var root = document.getElementById("recommend-root");
    var view = recommendState();
    var picked = view.picked;
    function card(field) {
      var on = picked.indexOf(field.id) !== -1;
      return '<article class="rec-card' + (on ? " is-rec" : "") + (field.id === "campus" ? " is-wide" : "") + '"><h3>' + esc(field.name) +
        (on ? ' <span class="rec-badge">추천</span>' : "") + "</h3>" + (field.desc ? "<p>" + esc(field.desc) + "</p>" : "") +
        '<div class="rec-links">' + field.links.map(function (link) { return outLink(link[1], link[0]); }).join("") + "</div></article>";
    }
    var sorted = RECOMMEND_FIELDS.filter(function (f) { return picked.indexOf(f.id) !== -1; })
      .concat(RECOMMEND_FIELDS.filter(function (f) { return picked.indexOf(f.id) === -1; }));
    var chips = "";
    if (view.logged) {
      chips = '<section class="rec-pick"><h2>내 경험에 맞는 분야 (교외활동-위비티)</h2><p class="muted">' +
        (view.saved ? "직접 고른 관심 분야예요. 이 브라우저에만 저장돼요."
          : (picked.length ? "내 경험카드를 보고 골랐어요. 칩을 눌러 바꿀 수 있어요." : "관심 분야를 고르면 맨 위에 보여 드려요.")) +
        '</p><div class="rec-chips">' + RECOMMEND_FIELDS.filter(function (f) { return f.chip; }).map(function (f) {
          return '<button type="button" data-interest="' + f.id + '" aria-pressed="' + (picked.indexOf(f.id) !== -1) + '">#' + esc(f.chip) + "</button>";
        }).join("") + (view.saved && view.hasCards ? '<button type="button" class="text-btn" data-interest-reset>내 경험카드로 다시 추천</button>' : "") + "</div></section>";
    }
    root.innerHTML = chips + '<div class="rec-grid">' + sorted.filter(function (f) { return f.id !== "campus"; }).map(card).join("") + "</div>";
    document.getElementById("wind-badge").hidden = picked.indexOf("campus") === -1;
    loadWind();
    renderWind();
  }
  function toggleInterest(id) {
    var next = recommendState().picked.slice();
    var at = next.indexOf(id);
    if (at === -1) next.push(id); else next.splice(at, 1);
    interestNow = next;
    writeInterests(next);
    renderRecommend();
  }
  // 경험카드 상세·팝업 아래의 버튼 두 개
  function recommendButtonsHtml(record) {
    var id = fieldsForRecord(record).filter(function (f) { return f !== "campus"; })[0] || keywordFields(record)[0] || "policy";
    var field = RECOMMEND_FIELDS.filter(function (f) { return f.id === id; })[0];
    return '<div class="rec-actions">' + outLink(field.links[0][1], "이 분야 공모전 찾아보기") + outLink("wind", "교내 활동 찾아보기") + "</div>";
  }

  // ===== 교내 활동: 가천대 WIND 공고 (Edge Function get-wind-programs가 돌려주는 목록만 보여 준다) =====
  var WIND_HOME = "https://wind.gachon.ac.kr/";
  var WIND_PIP = "assets/pip-bulb.png";           // 공고 그림이 없거나 열리지 않을 때
  var wind = { status: "idle", list: [], at: 0, q: "", cat: "", dept: "", all: false, opener: null, zoomOpener: null };
  var WIND_NO_CAT = "기타 교내 활동";
  var WIND_TITLE_KEY = "p_infinite_wind_title";   // '이 활동 경험 기록하기'로 넘기는 프로그램명
  function windCategory(p) { return windText(p.category) || WIND_NO_CAT; }

  function windText(value) { return value == null ? "" : String(value).trim(); }
  function windHidden(p) { return /비공개|삭제|숨김|중단|private|delet|hidden|draft/i.test(windText(p.status)); }
  function windClosed(p) {
    return (typeof p.days_left === "number" && p.days_left < 0) || /마감(?!\s*임박)|종료|closed/i.test(windText(p.status));
  }
  // 마감이 가까운 순서. 마감일이 없는 공고는 그 뒤, 마감된 공고는 맨 뒤.
  function windPrepare(programs) {
    function rank(p) { return windClosed(p) ? 2 : (windText(p.deadline) ? 0 : 1); }
    return programs.filter(function (p) { return p && windText(p.title) && !windHidden(p); }).sort(function (a, b) {
      return rank(a) - rank(b) || windText(a.deadline).localeCompare(windText(b.deadline));
    });
  }
  function windFetch() {
    function get(failed) {
      var cfg = window.PINFINITE_SUPABASE || {};
      if (!window.fetch || !cfg.url) return Promise.resolve(failed);
      return window.fetch(cfg.url + "/functions/v1/get-wind-programs", { headers: { apikey: cfg.key } }).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }).then(function (data) { return { data: data }; }).catch(function () { return failed; });
    }
    return cloud.client.functions.invoke("get-wind-programs", { body: {} }).then(function (res) {
      return res.error || !res.data || res.data.success !== true ? get(res) : res;
    }, function (err) { return get({ error: err }); });
  }
  function loadWind() {
    if (wind.status === "loading" || wind.status === "error" || wind.status === "auth") return;
    if (wind.status === "ok" && Date.now() - wind.at < 600000) return;
    if (!cloud || !cloud.on) { wind.status = "error"; return; }
    if (!cloud.client) return;                    // 연결 준비 전이면 다음 화면 갱신 때 다시
    wind.status = "loading";
    var timer;
    var timeout = new Promise(function (resolve, reject) {
      timer = window.setTimeout(function () { reject(new Error("timeout")); }, 15000);
    });
    Promise.race([windFetch(), timeout]).then(function (res) {
      window.clearTimeout(timer);
      if (res.error) {
        var code = res.error.context && res.error.context.status;
        wind.status = (code === 401 || code === 403) && !currentUser().authorId ? "auth" : "error";
      } else if (!res.data || res.data.success !== true || !Array.isArray(res.data.programs)) {
        wind.status = "error";
      } else {
        wind.list = windPrepare(res.data.programs);
        wind.updated = windUpdatedAt(res.data);
        wind.at = Date.now();
        wind.status = "ok";
      }
      renderWind();
    }).catch(function () {
      window.clearTimeout(timer);
      wind.status = "error";
      renderWind();
    });
  }
  function windUpdatedAt(data) {
    var keys = ["updated_at", "last_updated", "updatedAt", "synced_at"];
    var found = 0;
    [data].concat(data.programs || []).forEach(function (row) {
      keys.forEach(function (key) {
        var time = row && row[key] ? new Date(row[key]).getTime() : NaN;
        if (time > found) found = time;
      });
    });
    return found;
  }
  function windUpdatedText() {
    if (!wind.updated) return "정기적으로 업데이트돼요.";
    var d = new Date(wind.updated);
    return "마지막 업데이트: " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + d.getHours() + "시";
  }
  function windDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(windText(value));
    return m ? m[1] + ". " + Number(m[2]) + ". " + Number(m[3]) + "." : windText(value);
  }
  function windDday(p) {
    if (windClosed(p)) return "";
    if (windText(p.d_day)) return windText(p.d_day);
    if (typeof p.days_left !== "number") return "";
    return p.days_left === 0 ? "D-DAY" : "D-" + p.days_left;
  }
  // 칩 대신: D-Day 하나만 배지, 분야·상태는 회색 글자 한 줄
  function windTags(p) {
    var dday = windDday(p);
    var info = [windCategory(p), windText(p.status) || (windClosed(p) ? "마감" : "")].filter(Boolean).join(" · ");
    return '<p class="wind-tags">' + (dday ? '<span class="wind-dday">' + esc(dday) + "</span>" : "") +
      (info ? '<span class="wind-info">' + esc(info) + "</span>" : "") + "</p>";
  }
  function windImage(p) {
    var url = windText(p.image_url);
    var own = /^https:\/\//i.test(url);
    var img = '<img src="' + esc(own ? url : WIND_PIP) + '" alt="' + (own ? esc(windText(p.title) + " 포스터") : "") + '" loading="lazy" referrerpolicy="no-referrer"' + (own ? " data-wind-img" : "") + ">";
    if (!own) return '<div class="wind-thumb">' + img + "</div>";
    return '<button type="button" class="wind-thumb" data-wind-zoom aria-label="' + esc(windText(p.title) + " 포스터 크게 보기") + '">' + img + "</button>";
  }
  function windImageFail(event) {
    var img = event.target;
    if (!img || !img.hasAttribute || !img.hasAttribute("data-wind-img")) return;
    img.removeAttribute("data-wind-img");
    img.src = WIND_PIP;
    img.alt = "";
    var box = img.closest("[data-wind-zoom]");
    if (box) { box.removeAttribute("data-wind-zoom"); box.removeAttribute("aria-label"); box.disabled = true; }
  }
  function openWindZoom(button) {
    var img = button.querySelector("img");
    var big = document.getElementById("wind-zoom-img");
    big.src = img.src;
    big.alt = img.alt;
    wind.zoomOpener = button;
    document.getElementById("wind-zoom").hidden = false;
    document.getElementById("wind-zoom-close").focus();
  }
  function closeWindZoom() {
    var zoom = document.getElementById("wind-zoom");
    if (!zoom || zoom.hidden) return false;
    zoom.hidden = true;
    var opener = wind.zoomOpener;
    wind.zoomOpener = null;
    if (opener && document.contains(opener)) opener.focus();
    return true;
  }
  // ===== 공고 저장: DB를 쓰지 않고 이 브라우저에만, 로그인한 계정별로 남긴다 =====
  var WIND_SAVED_KEY = "p_infinite_wind_saved_v1";
  function readWindSaved() {
    try {
      var all = JSON.parse(window.localStorage.getItem(WIND_SAVED_KEY));
      return all && typeof all === "object" ? all : {};
    } catch (err) { return {}; }
  }
  function mySavedWind() {
    var me = currentUser().authorId;
    var list = me ? readWindSaved()[me] : null;
    return Array.isArray(list) ? list : [];
  }
  function isWindSaved(id) {
    return mySavedWind().some(function (item) { return item.id === String(id); });
  }
  function windSaveButton(id, withText) {
    if (isStaff()) return "";
    var on = isWindSaved(id);
    var label = on ? "공고 저장 취소" : "공고 저장" + (currentUser().authorId ? "" : " (로그인 필요)");
    return '<button type="button" class="act-btn" data-wind-save="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + label + '" title="' + (on ? "저장 취소" : "저장") + '">' +
      bookmarkIcon(on) + (withText ? "<span>" + (on ? "저장됨" : "저장") + "</span>" : "") + "</button>";
  }
  function toggleWindSaved(id) {
    if (needLogin()) return false;
    if (isStaff()) { window.alert(staffName() + " 계정은 공고를 저장할 수 없어요."); return false; }
    var list = mySavedWind();
    var next = list.filter(function (item) { return item.id !== id; });
    if (next.length === list.length) {
      var p = wind.list.filter(function (item) { return String(item.program_id) === id; })[0];
      if (!p) return false;
      next.push({ id: id, title: windText(p.title), department: windText(p.department), deadline: windText(p.deadline),
        url: windText(p.source_url), savedAt: new Date().toISOString() });
    }
    var all = readWindSaved();
    all[currentUser().authorId] = next;
    try { window.localStorage.setItem(WIND_SAVED_KEY, JSON.stringify(all)); }
    catch (err) { window.alert("이 브라우저에는 저장할 수 없어요. 개인정보 보호 모드인지 확인해 주세요."); return false; }
    return true;
  }
  // 저장해 둔 마감일로 오늘 기준 남은 날을 센다.
  function windDaysLeft(deadline) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(windText(deadline));
    if (!m) return null;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - today) / 86400000);
  }
  // MY ARCHIVE '저장' 탭의 공고 목록 (마감이 가까운 순서, 지난 공고는 뒤로)
  function windSavedHtml(q) {
    function rank(item) {
      var left = windDaysLeft(item.deadline);
      return left === null ? 1 : left < 0 ? 2 : 0;
    }
    var all = mySavedWind();
    var word = windText(q).toLowerCase();
    var list = all.filter(function (item) {
      return !word || windText(item.title).toLowerCase().indexOf(word) !== -1;
    }).sort(function (a, b) {
      return rank(a) - rank(b) || windText(a.deadline).localeCompare(windText(b.deadline));
    });
    var rows = list.map(function (item) {
      var left = windDaysLeft(item.deadline);
      var dday = left === null ? "" : left < 0 ? "마감" : left === 0 ? "D-DAY" : "D-" + left;
      var url = /^https?:\/\//i.test(windText(item.url)) ? item.url : WIND_HOME;
      return '<li><div class="wind-saved-text">' + (dday ? '<span class="' + (left < 0 ? "chip" : "wind-dday") + '">' + dday + "</span>" : "") +
        "<strong>" + esc(item.title) + '</strong><span class="muted">' + esc(item.department) +
        (item.deadline ? (item.department ? " · " : "") + "신청 마감 " + esc(windDate(item.deadline)) : "") + "</span></div>" +
        '<div class="wind-saved-actions"><a class="btn btn-line" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">원문 보기 <span aria-hidden="true">↗</span></a>' +
        windSaveButton(item.id, false) + "</div></li>";
    }).join("");
    return "<h2>저장한 WIND 공고</h2>" +
      (rows ? '<ul class="wind-saved-list">' + rows + "</ul>"
        : all.length ? '<p class="empty">해당하는 공고가 없어요.</p>'
        : '<p class="empty">아직 저장한 공고가 없어요. <a href="#/recommend">활동 추천에서 찾아보기</a></p>') +
      '<p class="field-hint">이 브라우저에만 저장돼요. 다른 기기나 브라우저에서는 보이지 않아요.</p>';
  }
  function windCard(p) {
    var meta = (windText(p.department) ? "<div><dt>운영 부서</dt><dd>" + esc(p.department) + "</dd></div>" : "") +
      (windText(p.deadline) ? "<div><dt>신청 마감</dt><dd>" + esc(windDate(p.deadline)) + "</dd></div>" : "");
    return '<article class="wind-card">' + windImage(p) + '<div class="wind-body">' + windTags(p) + "<h3>" + esc(p.title) + "</h3>" +
      '<dl class="wind-meta">' + meta + "</dl>" +
      '<div class="wind-actions"><button type="button" class="btn btn-line" data-wind-open="' + esc(p.program_id) + '">상세보기</button>' +
      windSaveButton(p.program_id, false) + "</div></div></article>";
  }
  function windState(text, extra, loading) {
    return '<div class="wind-state">' + (loading ? '<img class="ai-pip" src="assets/pip-ask.png" alt="">' : "") +
      "<p>" + esc(text) + "</p>" + (extra || "") + "</div>";
  }
  function renderWind() {
    var list = document.getElementById("wind-list");
    if (!list) return;
    var search = document.getElementById("wind-q");
    var cats = document.getElementById("wind-cats");
    var more = document.getElementById("wind-all");
    var ready = wind.status === "ok" && wind.list.length > 0;
    search.hidden = !ready;
    var updated = document.getElementById("wind-updated");
    updated.hidden = !ready;
    updated.textContent = ready ? windUpdatedText() : "";
    cats.hidden = true;
    more.hidden = true;
    var dept = document.getElementById("wind-dept");
    var count = document.getElementById("wind-count");
    dept.hidden = !ready;
    count.textContent = "";
    var homeLink = '<a class="btn btn-line" href="' + WIND_HOME + '" target="_blank" rel="noopener noreferrer">WIND 공식 홈페이지 바로가기 <span aria-hidden="true">↗</span></a>';
    if (wind.status === "idle" || wind.status === "loading") { list.innerHTML = windState("WIND 공고를 불러오는 중이에요…", "", true); return; }
    if (wind.status === "auth") { list.innerHTML = windState("로그인하면 교내 공고를 볼 수 있어요.", homeLink); return; }
    if (wind.status === "error") { list.innerHTML = windState("공고를 불러오지 못했어요.", homeLink); return; }
    if (!wind.list.length) { list.innerHTML = windState("지금 볼 수 있는 WIND 공고가 없어요.", homeLink); return; }

    function uniq(read) {
      var seen = [];
      wind.list.forEach(function (p) { var v = read(p); if (v && seen.indexOf(v) === -1) seen.push(v); });
      return seen;
    }
    var names = uniq(windCategory).sort(function (a, b) { return (a === WIND_NO_CAT) - (b === WIND_NO_CAT); });
    var depts = uniq(function (p) { return windText(p.department); }).sort();
    if (wind.cat && names.indexOf(wind.cat) === -1) wind.cat = "";
    if (wind.dept && depts.indexOf(wind.dept) === -1) wind.dept = "";
    if (names.length > 1) {
      var items = [["", "전체"]].concat(names.map(function (name) { return [name, name]; }));
      cats.hidden = false;
      cats.innerHTML = items.map(function (item) {
        return '<button type="button" data-wind-cat="' + esc(item[0]) + '" aria-pressed="' + (wind.cat === item[0]) + '">' + esc(item[1]) + "</button>";
      }).join("");
    }
    dept.innerHTML = '<option value="">운영 부서 전체</option>' + depts.map(function (name) {
      return '<option value="' + esc(name) + '">' + esc(name) + "</option>";
    }).join("");
    dept.value = wind.dept;
    var q = wind.q.toLowerCase().replace(/\s+/g, "");
    var found = wind.list.filter(function (p) {
      if (wind.cat && windCategory(p) !== wind.cat) return false;
      if (wind.dept && windText(p.department) !== wind.dept) return false;
      return !q || windText(p.title).toLowerCase().replace(/\s+/g, "").indexOf(q) !== -1;
    });
    var narrowed = !!(q || wind.cat || wind.dept);
    count.textContent = (narrowed ? "조건에 맞는 공고 " : "공고 ") + found.length + "개";
    var shown = narrowed || wind.all ? found : found.slice(0, 3);
    list.innerHTML = shown.length ? '<div class="wind-grid">' + shown.map(windCard).join("") + "</div>"
      : windState("조건에 맞는 공고가 없어요.", "");
    more.hidden = narrowed || found.length <= 3;
    more.textContent = wind.all ? "접기" : "전체 보기 (" + found.length + ")";
    more.setAttribute("aria-expanded", String(wind.all));
  }
  // 같은 주제로 볼 말 묶음 (예: 영상 공모전 ↔ 영상 제작 경험, 서포터즈 ↔ 홍보·SNS 경험)
  var WIND_TOPICS = [["영상", "촬영", "편집", "유튜브", "ucc", "숏폼", "미디어"], ["서포터즈", "홍보", "sns", "마케팅", "콘텐츠", "기자단"],
    ["정책", "행정", "지역"], ["봉사", "재능기부", "나눔"], ["창업", "취업", "진로"], ["학술", "논문", "연구", "학회", "세미나"], ["아이디어", "기획", "제안"]];
  // 공고 제목·분야와 관련 있는 경험카드 (지금 사용자가 볼 수 있는 공개 카드만, 최대 3개)
  function windRelated(p) {
    var head = windText(p.title) + " " + windText(p.category);
    var common = /^(20\d\d.*|\d+.*|제\d+.*|프로그램|모집|참여|후기|안내|신청|학년도|학기|계절학기|동계|하계|특강|교육|운영|선발|대상|재학생|학생|가천|가천대|가천대학교|위한|관련|과정|지원|센터|공모전)$/;
    var words = head.split(/[^가-힣A-Za-z0-9]+/).filter(function (w) { return w.length >= 2 && !common.test(w); });
    (head.match(/봉사|서포터즈|홍보|마케팅|영상|정책|아이디어|창업|취업|논문|학술|멘토링/g) || []).forEach(function (w) {
      if (words.indexOf(w) === -1) words.push(w);
    });
    var kinds = [];
    if (/공모|경진|콘테스트/.test(head)) kinds.push("공모전");
    if (/서포터즈|대외활동|기자단|홍보대사/.test(head)) kinds.push("대외활동");
    var user = currentUser();
    return libraryRecords().filter(function (r) { return canView(r, user); }).map(function (r) {
      var text = [r.title, categoryLabel(r)].concat(r.tags || [], problemTags(r)).join(" ").toLowerCase();
      var score = words.filter(function (w) { return text.indexOf(w.toLowerCase()) !== -1; }).length * 2;
      if (kinds.indexOf(normCategory(r.category)) !== -1) score += 1;
      var lowHead = head.toLowerCase();
      WIND_TOPICS.forEach(function (group) {
        function has(source) { return group.some(function (w) { return source.indexOf(w) !== -1; }); }
        if (has(lowHead) && has(text)) score += 2;
      });
      return { record: r, score: score };
    }).filter(function (row) { return row.score > 0; }).sort(function (a, b) {
      return b.score - a.score;
    }).slice(0, 3).map(function (row) { return row.record; });
  }
  function openWindModal(id, opener) {
    var p = wind.list.filter(function (item) { return String(item.program_id) === id; })[0];
    if (!p) return;
    var url = /^https?:\/\//i.test(windText(p.source_url)) ? windText(p.source_url) : WIND_HOME;
    function row(label, value) { return windText(value) ? "<div><dt>" + label + "</dt><dd>" + esc(value) + "</dd></div>" : ""; }
    var related = windRelated(p);
    wind.opener = opener || null;
    document.getElementById("wind-modal-title").textContent = p.title;
    document.getElementById("wind-modal-actions").innerHTML = windSaveButton(p.program_id, true);
    document.getElementById("wind-modal-body").innerHTML = windImage(p) + windTags(p) +
      (windText(p.description) ? '<p class="wind-desc">' + esc(p.description) + "</p>" : '<p class="wind-desc muted">자세한 내용은 WIND 원문에서 확인해 주세요.</p>') +
      '<dl class="wind-meta">' + row("신청 대상", windText(p.target) || "공식 공고에서 확인해 주세요") + row("운영 부서", windText(p.department) || "공식 공고에서 확인해 주세요") + row("신청 마감", windDate(p.deadline) || "공식 공고에서 확인해 주세요") + row("출처", p.source) + "</dl>" +
      '<a class="btn btn-yellow btn-block wind-apply" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">신청하기 <span aria-hidden="true">↗</span></a>' +
      '<section class="wind-related"><h3>먼저 경험한 학우들의 이야기가 궁금하다면?</h3>' +
      (related.length ? related.map(function (r) {
        return '<button type="button" data-wind-card="' + esc(r.recordId) + '"><strong>' + esc(r.title) + "</strong><span>" +
          esc([recordGroupLabel(r) || "소속 미기록", r.anonymous === true ? "" : authorLabel(r), r.year || "연도 미기록"].filter(Boolean).join(" · ")) + "</span></button>";
      }).join("") : '<p class="muted">아직 관련 경험카드가 없어요.</p>') +
      (isStaff() ? "" : '<button type="button" class="btn btn-line btn-block" data-wind-record="' + esc(p.program_id) + '">이 활동 경험 기록하기</button>') +
      "</section>";
    var modal = document.getElementById("wind-modal");
    modal.hidden = false;
    modal.querySelector(".modal-card").scrollTop = 0;
    document.getElementById("wind-modal-close").focus();
  }
  function closeWindModal() {
    var modal = document.getElementById("wind-modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    var opener = wind.opener;
    wind.opener = null;
    if (opener && document.contains(opener)) opener.focus();
  }
  function startWindRecord(id) {
    var p = wind.list.filter(function (item) { return String(item.program_id) === id; })[0];
    if (!p) return;
    try { window.sessionStorage.setItem(WIND_TITLE_KEY, JSON.stringify({ title: windText(p.title), at: Date.now() })); } catch (err) {}
    closeWindModal();
    location.hash = "#/record";
  }
  // 새 기록의 1단계에서 한 번만 채운다. 30분이 지나면 버린다.
  function applyWindTitle(form) {
    var saved = null;
    try { saved = JSON.parse(window.sessionStorage.getItem(WIND_TITLE_KEY)); } catch (err) {}
    if (!saved) return;
    try { window.sessionStorage.removeItem(WIND_TITLE_KEY); } catch (err) {}
    if (!saved.title || Date.now() - saved.at > 1800000 || form.elements.title.value.trim()) return;
    form.elements.title.value = saved.title.slice(0, 120);
    var hint = document.getElementById("once-hint");
    hint.textContent = "WIND 공고에서 활동명을 가져왔어요. 필요하면 고쳐 주세요.";
    hint.hidden = false;
  }
  function focusWindSave(box, id) {
    var button = box.querySelector('[data-wind-save="' + CSS.escape(id) + '"]');
    if (button) button.focus();
  }
  function bindWind() {
    var view = document.getElementById("view-recommend");
    var modal = document.getElementById("wind-modal");
    view.addEventListener("click", function (event) {
      var cat = event.target.closest("[data-wind-cat]");
      if (cat) { wind.cat = cat.getAttribute("data-wind-cat"); renderWind(); return; }
      if (event.target.closest("#wind-all")) { wind.all = !wind.all; renderWind(); return; }
      var save = event.target.closest("[data-wind-save]");
      if (save) {
        var id = save.getAttribute("data-wind-save");
        if (toggleWindSaved(id)) { renderWind(); focusWindSave(view, id); }
        return;
      }
      var zoom = event.target.closest("[data-wind-zoom]");
      if (zoom) { openWindZoom(zoom); return; }
      var open = event.target.closest("[data-wind-open]");
      if (open) openWindModal(open.getAttribute("data-wind-open"), open);
    });
    document.getElementById("wind-q").addEventListener("input", function (event) {
      wind.q = event.target.value.trim();
      renderWind();
    });
    document.getElementById("wind-dept").addEventListener("change", function (event) {
      wind.dept = event.target.value;
      renderWind();
    });
    var zoomBox = document.getElementById("wind-zoom");
    zoomBox.addEventListener("click", function (event) {
      if (event.target === zoomBox || event.target.closest("#wind-zoom-close")) closeWindZoom();
    });
    modal.addEventListener("click", function (event) {
      if (event.target === modal || event.target.closest("#wind-modal-close")) { closeWindModal(); return; }
      var zoom = event.target.closest("[data-wind-zoom]");
      if (zoom) { openWindZoom(zoom); return; }
      var recordButton = event.target.closest("[data-wind-record]");
      if (recordButton) { startWindRecord(recordButton.getAttribute("data-wind-record")); return; }
      var save = event.target.closest("[data-wind-save]");
      if (save) {
        var id = save.getAttribute("data-wind-save");
        if (toggleWindSaved(id)) {
          document.getElementById("wind-modal-actions").innerHTML = windSaveButton(id, true);
          renderWind();
          wind.opener = view.querySelector('[data-wind-open="' + CSS.escape(id) + '"]');
          focusWindSave(modal, id);
        }
        return;
      }
      var card = event.target.closest("[data-wind-card]");
      if (card) { closeWindModal(); openCardModal(card.getAttribute("data-wind-card")); }
    });
    view.addEventListener("error", windImageFail, true);
    modal.addEventListener("error", windImageFail, true);
    // 불러오지 못했던 경우에는 이 화면에 다시 들어올 때 한 번 더 시도한다.
    window.addEventListener("hashchange", function () {
      if (wind.status === "error" || wind.status === "auth") { wind.status = "idle"; if (parseRoute().view === "recommend") renderRecommend(); }
    });
  }

  function renderHome() {
    renderCards(
      document.getElementById("home-recent"),
      publicRecords().slice(0, 3),
      "아직 학과에 공개된 경험카드가 없습니다."
    );
  }

  function renderLibrary() {
    renderCards(
      document.getElementById("library-recent"),
      libraryRecords().slice(0, 3),
      "열람할 수 있는 경험카드가 없습니다."
    );
  }

  function selectedValues(params, key) {
    return params.getAll(key).map(function (value) { return String(value || "").trim(); }).filter(Boolean);
  }

  function libraryQuery(params, changes) {
    changes = changes || {};
    var next = new URLSearchParams();
    ["q", "sort", "club", "ptag"].forEach(function (key) {
      var value = Object.prototype.hasOwnProperty.call(changes, key) ? changes[key] : (params.get(key) || "");
      if (value) next.set(key, value);
    });
    ["cat", "tag"].forEach(function (key) {
      var values = Object.prototype.hasOwnProperty.call(changes, key) ? changes[key] : params.getAll(key);
      (values || []).forEach(function (value) {
        if (value) next.append(key, value);
      });
    });
    var qs = next.toString();
    return "#/library/search" + (qs ? "?" + qs : "");
  }

  function toggleValue(list, value) {
    var next = list.slice();
    var index = next.indexOf(value);
    if (index === -1) next.push(value);
    else next.splice(index, 1);
    return next;
  }

  function searchPool(params) {
    var q = (params.get("q") || "").trim().toLowerCase();
    var cats = selectedValues(params, "cat").slice(0, 1);
    var tags = selectedValues(params, "tag");
    var club = params.get("club") || "";
    var ptag = params.get("ptag") || "";
    var list = libraryRecords().filter(function (record) {
      // V5: 기록 유형(개인 활동 / 동아리 활동) → 동아리(너울 / WHY NOT / 행아웃) 순서로 좁힌다.
      if (!isClubActivityRecord(record) || club === "personal") return false;
      if (club && club !== "clubs" && record.groupId !== club) return false;
      if (cats.length && cats.indexOf(normCategory(record.category)) === -1) return false;
      var recordTags = Array.isArray(record.tags) ? record.tags : [];
      if (tags.length && tags.some(function (tag) { return recordTags.indexOf(tag) === -1; })) return false;
      if (ptag && problemTags(record).indexOf(ptag) === -1) return false;
      if (!q) return true;
      var hay = [
        record.recordId, record.title, recordGroupLabel(record), record.year, record.category,
        storyText(record), record.source, authorLabel(record)
      ].concat(recordTags).join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    if (params.get("sort") === "old") list.reverse();
    return list;
  }

  var SIDE_NOTE_STAFF = "관리자·지도교수 계정은 모든 동아리 공개 카드와 학과 승인 카드를 볼 수 있어요. 나만 보기·작성 중·승인 대기 기록은 나오지 않아요.";
  var sideClubsOpen = false;  var sideClubSeen = "";

  function renderResults(params) {
    var input = document.getElementById("result-q");
    input.value = params.get("q") || "";
    var chosenCats = selectedValues(params, "cat").slice(0, 1);
    if (selectedValues(params, "cat").length > 1) {
      location.hash = libraryQuery(params, { cat: chosenCats });
      return;
    }
    var chosenTags = selectedValues(params, "tag");
    var queryText = (params.get("q") || "").trim();
    var chosenClub = params.get("club") || "";
    if (chosenClub === "personal") {
      location.hash = libraryQuery(params, { club: "" });
      return;
    }
    if (chosenClub && chosenClub !== "clubs" && !clubShortLabel(chosenClub)) chosenClub = "";
    var clubName = chosenClub === "clubs" ? "동아리 활동" : clubShortLabel(chosenClub);
    var chosenPtag = params.get("ptag") || "";
    var filtered = chosenCats.length || chosenTags.length || queryText || chosenClub || chosenPtag;
    var matches = searchPool(params);
    document.getElementById("result-title").textContent = clubName ? clubName + " 라이브러리" : "경험카드 라이브러리";
    var sideNote = document.querySelector("#lib-side .side-note");
    if (sideNote) {
      if (sideNote.getAttribute("data-student") === null) sideNote.setAttribute("data-student", sideNote.textContent);
      sideNote.textContent = isStaff() ? SIDE_NOTE_STAFF : sideNote.getAttribute("data-student");
    }
    var pool = libraryRecords();
    function countOf(fn) { return pool.filter(fn).length; }
    function sideLink(href, label, on, n, extraClass) {
      return '<a class="' + (extraClass || "") + '" href="' + href + '"' + (on ? ' aria-current="true"' : "") + "><span>" + esc(label) + "</span>" +
        (typeof n === "number" ? '<span class="side-count">' + n + "</span>" : "") + "</a>";
    }
    function sideLink(href, label, on, n) {
      return '<a href="' + href + '"' + (on ? ' aria-current="true"' : "") + "><span>" + esc(label) + "</span>" +
        (typeof n === "number" ? '<span class="side-count">' + n + "</span>" : "") + "</a>";
    }
    var oneClub = chosenClub === "clubs" ? "" : chosenClub;
    // 다른 곳에서 동아리를 고르고 들어오면 목록을 펼쳐 둔다.
    if (oneClub && oneClub !== sideClubSeen) sideClubsOpen = true;
    sideClubSeen = oneClub;
    document.getElementById("side-clubs").innerHTML = sideLink(libraryQuery(params, { club: "" }), "전체", !oneClub, pool.length) +
      '<button type="button" class="side-parent' + (sideClubsOpen ? " is-open" : "") + '" id="side-club-toggle" aria-expanded="' + (sideClubsOpen ? "true" : "false") + '"' +
      (oneClub && !sideClubsOpen ? ' aria-current="true"' : "") + "><span>동아리 활동</span>" +
      '<span class="side-count">' + countOf(function (r) { return !!r.groupId; }) + "</span></button>" +
      (sideClubsOpen ? '<div class="side-sub" role="group" aria-label="동아리">' + DEPT_CLUBS.map(function (c) {
        return sideLink(libraryQuery(params, { club: c.clubId }), c.label, oneClub === c.clubId, countOf(function (r) { return r.groupId === c.clubId; }));
      }).join("") + "</div>" : "");
    var catSelect = document.getElementById("filter-cat");
    catSelect.innerHTML = [["", "전체"]].concat(CLUB_CATEGORIES.map(function (cat) { return [cat, cat]; })).map(function (item) {
      return '<option value="' + esc(item[0]) + '">' + esc(item[1]) + "</option>";
    }).join("");
    catSelect.value = chosenCats[0] || "";
    document.getElementById("result-count").textContent = (filtered ? "검색 결과 " : "전체 ") + matches.length + "개";
    document.getElementById("result-sort").value = params.get("sort") === "old" ? "old" : "new";

    var chips = [];
    if (chosenPtag) chips.push('<a href="' + libraryQuery(params, { ptag: "" }) + '">문제 유형: ' + esc(chosenPtag) + " ×</a>");
    if (chosenClub) chips.push('<a href="' + libraryQuery(params, { club: "" }) + '">' + esc(clubName) + " ×</a>");
    if (queryText) {
      chips.push('<a href="' + libraryQuery(params, { q: "" }) + '">검색: ' + esc(queryText) + " ×</a>");
    }
    chosenCats.forEach(function (cat) {
      chips.push('<a href="' + libraryQuery(params, { cat: chosenCats.filter(function (item) { return item !== cat; }) }) + '">' + esc(cat) + " ×</a>");
    });
    chosenTags.forEach(function (tag) {
      chips.push('<a href="' + libraryQuery(params, { tag: chosenTags.filter(function (item) { return item !== tag; }) }) + '">#' + esc(tag) + " ×</a>");
    });
    if (filtered) chips.push('<a href="#/library/search">필터 지우기</a>');
    document.getElementById("result-filters").innerHTML = chips.join("");

    var pageSize = 6;
    var pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
    var page = parseInt(params.get("page") || "1", 10);
    if (!page || page < 1) page = 1;
    if (page > pageCount) page = pageCount;
    var slice = matches.slice((page - 1) * pageSize, page * pageSize);
    var list = document.getElementById("result-list");
    list.classList.toggle("is-list", state.listMode === "list");
    renderCards(list, slice, "열람할 수 있는 경험카드가 없습니다.");

    var pager = document.getElementById("result-pages");
    if (matches.length <= pageSize) {
      pager.innerHTML = "";
    } else {
      var base = new URLSearchParams(params);
      base.delete("page");
      var html = "";
      for (var i = 1; i <= pageCount; i += 1) {
        var next = new URLSearchParams(base);
        if (i > 1) next.set("page", String(i));
        var qs = next.toString();
        html += '<a href="#/library/search' + (qs ? "?" + qs : "") + '"' +
          (i === page ? ' aria-current="page"' : "") + ">" + i + "</a>";
      }
      pager.innerHTML = html;
    }
    document.getElementById("view-grid").setAttribute("aria-pressed", state.listMode === "grid" ? "true" : "false");
    document.getElementById("view-list").setAttribute("aria-pressed", state.listMode === "list" ? "true" : "false");
  }

  function renderDetail(path) {
    var root = document.getElementById("detail-root");
    var id = decodeURIComponent(path.split("/")[2] || "");
    var record = /^X[0-9A-Za-z]+$/.test(id) ? findRecord(id) : null;
    if (!record) {
      root.innerHTML = '<a class="back-link" href="#/library">← Library</a><div class="paper-doc"><h1>없는 경험카드입니다.</h1><p>삭제되었거나 볼 수 없는 기록입니다.</p></div>';
      return;
    }
    if (!isClubActivityRecord(record)) {
      root.innerHTML = '<a class="back-link" href="#/library">← Library</a><div class="paper-doc"><h1>동아리 활동 기록만 표시합니다.</h1><p>이 기록은 삭제하지 않고 이 브라우저에 보관만 되어 있습니다.</p></div>';
      return;
    }
    // 열 수 있는 카드는 render()가 팝업으로 띄운다. 여기는 안내 화면만.
    root.innerHTML = '<a class="back-link" href="#/library">← Library</a><div class="paper-doc"><h1>이 경험카드는 열려 있지 않습니다.</h1><p>이 기록은 지금 계정의 열람 범위 밖에 있습니다.</p></div>';
  }

  function ownRecords() {
    var me = currentUser().authorId;
    return state.records.filter(function (record) { return record.authorId === me; })
      .sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
  }

  function managedRecords() {
    return ownRecords().filter(isClubActivityRecord);
  }

  function recordLinks(records, emptyText) {
    if (!records.length) return '<p class="empty">' + esc(emptyText) + "</p>";
    return records.map(function (record) {
      return '<article class="row-card"><span class="row-id">' + esc(record.recordId) + "</span><span><a href=\"#/card/" +
        esc(record.recordId) + '"><strong>' + esc(record.title) + "</strong></a><small>" +
        esc(categoryLabel(record)) + " · " + esc(VIS_LABEL[record.visibility] || "") + " · " +
        esc(STATUS_LABEL[record.status] || "") + "</small></span><span><a href=\"#/trace?id=" +
        esc(record.recordId) + '">이어서 작성</a></span></article>';
    }).join("");
  }

  function phaseKey(record) {
    if (record.held === true) return "held";
    var label = phaseLabel(record);
    var map = {
      "작성 중": "writing",
      "나만 보기": "personal",
      "동아리 공유": "club",
      "동아리 공개 검토 대기": "pending",
      "학과 공개 검토 대기": "pending",
      "학과 공개 완료": "published",
      "수정 요청": "returned",
      "공개 중단": "stopped"
    };
    return map[label] || "writing";
  }

  function phaseMatch(record, phase) {
    if (!phase) return true;
    var key = phaseKey(record);
    if (phase === "writing") return key === "writing";
    if (phase === "mineonly" || phase === "private") return key === "personal" || key === "held";
    if (phase === "clubonly") return key === "club" && isActiveMember(currentUser().authorId, record.groupId);
    if (phase === "public" || phase === "share") {
      return key === "pending" || (record.visibility === "department" && (key === "published" || key === "returned" || key === "stopped"));
    }
    return key === phase;
  }

  function isOpenShare(record) {
    var key = phaseKey(record);
    return key === "club" || key === "published";
  }

  function archiveQuery(params, changes) {
    changes = changes || {};
    var next = new URLSearchParams();
    var tab = Object.prototype.hasOwnProperty.call(changes, "tab") ? changes.tab : (params.get("tab") || "");
    if (tab && tab !== "mine") next.set("tab", tab);
    ["phase", "q", "cat", "sort"].forEach(function (key) {
      var value = Object.prototype.hasOwnProperty.call(changes, key) ? changes[key] : (params.get(key) || "");
      if (value) next.set(key, value);
    });
    var qs = next.toString();
    return "#/archive" + (qs ? "?" + qs : "");
  }

  function archiveContext(params) {
    var phase = params.get("phase") || "";
    if (phase === "share") phase = "public";
    if (phase === "private") phase = "mineonly";
    var allowed = { "": true, writing: true, mineonly: true, clubonly: true, public: true };
    if (!allowed[phase]) phase = "";
    return {
      tab: isSupervisor() || (params.get("tab") === "saved" && !isAdmin()) ? "saved" : "mine",   // 지도교수는 저장한 카드만
      phase: phase,
      q: (params.get("q") || "").trim(),
      cat: params.get("cat") || "",
      sort: params.get("sort") || "new"
    };
  }

  function textHits(record, q) {
    if (!q) return true;
    var hay = [record.title, record.category].concat(record.tags || []).join(" ").toLowerCase();
    return hay.indexOf(q.toLowerCase()) !== -1;
  }

  function hasPublicationHistory(record) {
    if (!record || record.held === true) return true;
    if (record.reviewAction || record.reviewComment || record.reviewReason || record.reviewedAt || record.reviewedBy) return true;
    if (record.status === "pending" || record.status === "approved" || record.status === "returned") return true;
    if (record.visibility === "club" || record.visibility === "department") return true;
    if (record.shareConsent === true) return true;
    return false;
  }

  function continueHref(record) {
    var title = String(record.title || "").trim();
    if (!title || !record.category || !record.year) return onceHref(record);
    return "#/trace?id=" + encodeURIComponent(record.recordId);
  }

  function editHref(record) {
    if (!String(record.title || "").trim()) return onceHref(record);
    return "#/trace?id=" + encodeURIComponent(record.recordId);
  }

  function actionLink(href, label) {
    return '<a class="btn btn-line" href="' + href + '">' + label + "</a>";
  }

  // 상태별 색: 작성 중 회색 · 나만 보기 보라 · 동아리원만 초록 · 확인중 노랑 · 공개 파랑 · 수정 요청 주황 · 공개 중단 빨강
  var PHASE_TONE = { writing: "gray", personal: "purple", held: "purple", club: "green", pending: "yellow", published: "blue", returned: "orange", stopped: "red" };
  function phaseTone(record) { return PHASE_TONE[phaseKey(record)] || "gray"; }

  function archiveBadge(record) {
    var key = phaseKey(record);
    var label = {
      writing: "작성 중", personal: "나만 보기", held: "비공개 보관", club: "동아리원만",
      published: "학과 공개", pending: "확인중", returned: "수정 요청", stopped: "공개 중단"
    }[key] || "작성 중";
    return '<p class="archive-badge">' + label + "</p>";
  }

  function archiveWhere(record) {
    var club = recordGroupLabel(record) || "소속 미기록";
    var year = String(record.year || "").trim();
    var text = year ? club + " · " + year : club;
    return record.anonymous === true && record.visibility !== "private" ? text + " · 익명" : text;
  }

  function archiveActions(record) {
    var key = phaseKey(record);
    var id = esc(record.recordId);
    var edit = '<a class="btn btn-blue archive-main" href="' + editHref(record) + '">수정하기</a>';
    var primary = key === "writing"
      ? '<a class="btn btn-blue archive-main" href="' + continueHref(record) + '">이어 작성하기</a>'
      : (key === "pending" ? '<p class="archive-wait">확인중</p>' : edit);
    var manage = [
      actionLink("#/passport?id=" + id, "공개 관리"),
      '<button type="button" class="btn btn-line" data-archive-delete="' + id + '">삭제하기</button>'
    ];
    if (record.visibility !== "private") manage.splice(1, 0, '<button type="button" class="btn btn-line" data-archive-anon="' + id + '">' + (record.anonymous === true ? "닉네임 표시로 바꾸기" : "익명으로 바꾸기") + "</button>");
    return '<div class="archive-main-slot">' + primary + "</div>" +
      '<details class="record-manage"><summary>기록 관리</summary><div class="record-manage-actions">' + manage.join("") + "</div></details>";
  }

  function toggleAnonymous(recordId) {
    var record = findRecord(recordId);
    if (!record || record.authorId !== currentUser().authorId || record.visibility === "private" || state.recordsMode !== "ok") return;
    var next = record.anonymous !== true;
    var question = next
      ? "익명으로 바꿀까요? 다른 사람에게 작성자가 '익명'으로 보이고, 첨부파일 공유는 꺼져요."
      : "익명을 풀까요? 다른 사람에게 닉네임이 보여요.";
    if (!window.confirm(question)) return;
    var snap = cloneRecord(record);
    record.anonymous = next;
    if (next) record.fileShareConsent = false;
    record.updatedAt = new Date().toISOString();
    if (!persistRecords()) { restoreRecord(record, snap); return; }
    archiveNotice = next ? "익명으로 바꿨어요." : "닉네임 표시로 바꿨어요.";
    render();
  }

  function archiveCard(record, params) {
    var reason = shownReason(record.reviewReason || record.reviewComment);
    var key = phaseKey(record);
    var note = "";
    if ((key === "returned" || key === "stopped") && reason) {
      note = '<p class="review-note">' + (key === "stopped" ? "공개 중단 사유" : "검토 의견") + ": " + esc(reason) + "</p>";
    }
    return '<article class="exp-card archive-card tone-' + phaseTone(record) + '">' +
      '<a class="exp-tab" href="' + archiveQuery(params, { tab: "mine", phase: "", cat: normCategory(record.category) }) + '">' + esc(categoryLabel(record)) + "</a>" +
      archiveBadge(record) +
      '<a class="exp-title" href="#/card/' + esc(record.recordId) + '">' + esc(record.title || "제목 미기록") + "</a>" +
      '<p class="archive-club">' + esc(archiveWhere(record)) + "</p>" +
      '<p class="archive-date">수정 ' + esc(formatDate(record.updatedAt)) + "</p>" +
      note +
      '<div class="archive-actions">' + archiveActions(record) + "</div></article>";
  }

  function savedCard(item, params) {
    var record = findRecord(item.recordId);
    var user = currentUser();
    if (!record || !canView(record, user)) {
      return '<article class="exp-card archive-locked"><p>현재 열람할 수 없는 자료입니다.</p>' +
        '<div class="archive-actions"><button type="button" class="btn btn-line" data-bookmark="' + esc(item.recordId) + '">북마크 취소</button></div></article>';
    }
    return '<article class="exp-card archive-card">' +
      '<a class="exp-tab" href="' + archiveQuery(params, { tab: "saved", cat: normCategory(record.category) }) + '">' + esc(categoryLabel(record)) + "</a>" +
      '<a class="exp-title" href="#/card/' + esc(record.recordId) + '">' + esc(record.title || "제목 미기록") + "</a>" +
      '<p class="exp-meta">' + metaLine(record) + "</p>" +
      '<p class="exp-meta">저장 ' + esc(formatDate(item.savedAt)) + "</p>" +
      '<div class="archive-actions">' +
      reactionHtml(record) + '<button type="button" class="btn btn-line" data-bookmark="' + esc(record.recordId) + '">북마크 취소</button></div></article>';
  }

  function emptyArchive(text, href, button, image) {
    return '<div class="archive-empty"><img src="' + image + '" alt="">' +
      "<p>" + esc(text) + '</p><a class="btn btn-yellow" href="' + href + '">' + button + "</a></div>";
  }

  function myBookmarks() {
    return state.bookmarks.filter(function (item) {
      return item && item.authorId === currentUser().authorId;
    });
  }
  // V5: 상태는 네 가지로 묶는다. 공개 검토 대기·수정 요청·공개 중단은 각 기록의 상태 라벨로 보인다.
  // 맨 오른쪽 '저장'은 내가 저장한 경험카드와 WIND 공고.
  function archivePhasesHtml(params, ctx) {
    var phases = [
      ["", "전체"],
      ["writing", "작성 중", "gray"],
      ["mineonly", "나만 보기", "purple"],
      ["clubonly", "동아리원만", "green"],
      ["public", "공개", "blue"]
    ];
    var mineAll = managedRecords();
    var onlySaved = isSupervisor();   // 지도교수: 내 기록 필터 없이 '저장한 카드'만
    var html = onlySaved ? "" : phases.map(function (item) {
      var on = ctx.tab === "mine" && ctx.phase === item[0];
      var n = mineAll.filter(function (record) { return phaseMatch(record, item[0]); }).length;
      return '<a href="' + archiveQuery(params, { tab: "mine", phase: item[0] }) + '"' +
        (item[2] ? ' class="tone-' + item[2] + '"' : "") + (on ? ' aria-current="page"' : "") + ">" + item[1] + ' <span class="tab-count">' + n + "</span></a>";
    }).join("");
    if (isAdmin()) return html;
    return html + '<a href="' + archiveQuery(params, { tab: "saved", phase: "", sort: "" }) + '" class="tab-saved"' +
      (ctx.tab === "saved" ? ' aria-current="page"' : "") + '><span class="tab-ico">' + bookmarkIcon(false) + '</span>저장한 카드 <span class="tab-count">' + (myBookmarks().length + (onlySaved ? 0 : mySavedWind().length)) + "</span></a>";
  }
  function renderSaved(params, ctx, form, root, catSelect, sortSelect) {
    var marks = myBookmarks();
    form.hidden = !marks.length && (isSupervisor() || !mySavedWind().length);
    document.getElementById("archive-q").value = ctx.q;
    catSelect.value = CATEGORIES.indexOf(ctx.cat) === -1 ? "" : ctx.cat;
    sortSelect.innerHTML = '<option value="new">최근 저장순</option><option value="old">오래 저장순</option>';
    sortSelect.value = ctx.sort === "old" ? "old" : "new";
    var saved = marks.filter(function (item) {
      var record = findRecord(item.recordId);
      if (!record || !canView(record, currentUser())) return !ctx.q && !ctx.cat;
      if (ctx.cat && normCategory(record.category) !== ctx.cat) return false;
      return textHits(record, ctx.q);
    }).sort(function (a, b) {
      var order = String(a.savedAt).localeCompare(String(b.savedAt));
      return ctx.sort === "old" ? order : -order;
    });
    var bmIcon = '<span class="bm-ico">' + bookmarkIcon(false) + "</span>";
    var cards = state.bookmarksMode === "corrupt" ? '<p class="empty">북마크 저장소를 읽지 못했습니다.</p>'
      : saved.length ? '<div class="card-grid">' + saved.map(function (item) { return savedCard(item, params); }).join("") + "</div>"
      : marks.length ? '<p class="empty">해당하는 카드가 없습니다.</p>'
      : '<p class="empty">아직 저장한 카드가 없어요. 라이브러리에서 마음에 드는 카드의 ' + bmIcon + '를 눌러 보세요. <a href="#/library">라이브러리 둘러보기</a></p>';
    // 활동 유형 필터는 경험카드에만 해당하므로, 유형을 고르면 공고는 감춘다.
    root.innerHTML = '<p class="saved-note">라이브러리에서 ' + bmIcon + '를 누른 카드가 여기 모여요.</p>' +
      '<section class="saved-section"><h2>저장한 경험카드</h2>' + cards + "</section>" +
      (ctx.cat || isSupervisor() ? "" : '<section class="saved-section">' + windSavedHtml(ctx.q) + "</section>");
  }

  function renderArchive(params) {
    var ctx = archiveContext(params);

    var note = document.getElementById("archive-note");
    if (archiveNotice) {
      note.hidden = false;
      note.textContent = archiveNotice;
      archiveNotice = "";
    } else {
      note.hidden = true;
    }

    var form = document.getElementById("archive-search");
    var phaseBox = document.getElementById("archive-phases");
    var root = document.getElementById("archive-root");
    var catSelect = document.getElementById("archive-cat");
    var sortSelect = document.getElementById("archive-sort");
    if (ctx.tab === "questions" || ctx.tab === "answers") {
      form.hidden = true;
      phaseBox.innerHTML = "";
      root.innerHTML = ctx.tab === "questions" ? myQuestionsHtml() : myAnswersHtml();
      return;
    }

    if (catSelect.options.length === 1) {
      CATEGORIES.forEach(function (cat) {
        var option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        catSelect.appendChild(option);
      });
    }

    if (ctx.tab === "saved") {
      phaseBox.innerHTML = archivePhasesHtml(params, ctx);
      renderSaved(params, ctx, form, root, catSelect, sortSelect);
      return;
    }

    phaseBox.innerHTML = archivePhasesHtml(params, ctx);

    var mine = managedRecords();
    if (!mine.length) {
      form.hidden = true;
      root.innerHTML = emptyArchive("아직 남겨진 기록이 없어요.", "#/record", "첫 기록 시작하기", "assets/pip-rest.png");
      return;
    }
    form.hidden = false;
    document.getElementById("archive-q").value = ctx.q;
    catSelect.value = CATEGORIES.indexOf(ctx.cat) === -1 ? "" : ctx.cat;
    sortSelect.innerHTML = '<option value="new">최신 수정순</option><option value="old">오래된순</option><option value="year">활동연도순</option>';
    sortSelect.value = ctx.sort === "old" || ctx.sort === "year" ? ctx.sort : "new";
    var records = mine.filter(function (record) {
      if (!phaseMatch(record, ctx.phase)) return false;
      if (ctx.cat && normCategory(record.category) !== ctx.cat) return false;
      return textHits(record, ctx.q);
    });
    records.sort(function (a, b) {
      if (ctx.sort === "year") {
        var year = String(b.year || "").localeCompare(String(a.year || ""));
        if (year) return year;
      }
      var edited = String(a.updatedAt).localeCompare(String(b.updatedAt));
      return ctx.sort === "old" ? edited : -edited;
    });
    root.innerHTML = records.length
      ? '<div class="card-grid">' + records.map(function (record) { return archiveCard(record, params); }).join("") + "</div>"
      : '<p class="empty">해당하는 기록이 없습니다.</p>';
  }

  function holdRecord(id) {
    var record = findRecord(id);
    if (!record || record.authorId !== currentUser().authorId || record.held === true) return;
    if (!window.confirm("공개 또는 검토 이력이 있어 기록을 삭제하지 않고 비공개로 보관합니다. 계속할까요?")) return;
    if (state.recordsMode !== "ok") {
      archiveNotice = "저장소를 사용할 수 없어 보관하지 않았습니다.";
      render();
      return;
    }
    var snap = cloneRecord(record);
    record.held = true;
    record.visibility = "private";
    record.shareConsent = false;
    record.rightsConfirmed = false;
    record.fileShareConsent = false;
    record.status = "draft";
    record.passportDraft = null;
    record.updatedAt = new Date().toISOString();
    if (!persistRecords()) {
      restoreRecord(record, snap);
      archiveNotice = "보관하지 못했습니다. 기록은 그대로 두었습니다.";
    }
    render();
  }

  function deleteOwnRecord(id) {
    var record = findRecord(id);
    if (!record || record.authorId !== currentUser().authorId) return;
    var deleteAsk = hasPublicationHistory(record)
      ? "공개되었거나 검토 이력이 있는 기록이에요. 삭제하면 완전히 사라지고, 다른 학우의 저장·도움이 됐어요도 함께 지워져요. 삭제할까요?"
      : "이 기록을 삭제할까요? 라이브러리와 내 기록에서 사라집니다.";
    if (!window.confirm(deleteAsk)) return;
    if (state.recordsMode !== "ok") {
      archiveNotice = "저장소를 사용할 수 없어 삭제하지 않았습니다.";
      render();
      return;
    }
    var snap = cloneRecord(record);
    var index = state.records.indexOf(record);
    state.records.splice(index, 1);
    if (!persistRecords()) {
      state.records.splice(index, 0, snap);
      archiveNotice = "삭제하지 못했습니다. 기록은 그대로 두었습니다.";
      render();
      return;
    }
    var files = (snap.attachments || []).filter(function (file) { return file && file.fileId && file.stored; });
    Promise.all(files.map(function (file) { return deleteStoredFile(snap.recordId, file.fileId); })).then(function (results) {
      if (results.length && results.some(function (ok) { return !ok; })) {
        state.records.splice(index, 0, snap);
        if (!persistRecords()) {
          archiveNotice = "파일 정리를 마치지 못했고 기록도 되돌리지 못했습니다. 새로고침 후 기록을 확인해 주세요.";
        } else {
          archiveNotice = "파일 정리를 마치지 못해 기록을 되돌렸습니다.";
        }
        render();
      }
    });
    render();
  }

  var QUESTION_HINTS = {
    situation: "활동의 배경과 목적을 작성해 주세요.",
    difficulty: "예상하지 못한 문제나 고민이 있었나요?",
    action: "실제로 수행한 활동과 역할을 작성해 주세요.",
    lesson: "다른 학생에게 전달하고 싶은 노하우를 남겨주세요."
  };

  function externalLinkText(record, owner) {
    if (!owner) return "외부 링크는 작성자에게만 열려 있습니다.";
    if (record.externalLink && /^https?:\/\//i.test(record.externalLink)) {
      return '<a href="' + esc(record.externalLink) + '" rel="noopener noreferrer">' + esc(record.externalLink) + "</a>";
    }
    return esc(fieldText(record.externalLink));
  }

  function storedFiles(record) {
    return (Array.isArray(record && record.attachments) ? record.attachments : []).filter(function (file) { return file && file.stored; });
  }

  // V4: 작성자, 또는 '첨부파일 공유'에 동의한 공개 기록을 열람할 수 있는 로그인 사용자만 내려받는다.
  function canDownloadFiles(record, user) {
    user = user || currentUser();
    if (!record || !user.authorId) return false;
    if (record.authorId === user.authorId) return true;
    if (record.anonymous === true && !isAdmin(user)) return false;
    return record.fileShareConsent === true && record.shareConsent === true && record.authorVerified === true &&
      record.status === "approved" && record.held !== true && canUseService(user) && canView(record, user);
  }

  function attachmentText(record, owner) {
    var files = Array.isArray(record.attachments) ? record.attachments : [];
    if (!files.length) return "미기록";
    if (!owner) return "원본 파일은 작성자에게만 열려 있습니다.";
    return files.map(function (file) {
      return esc(file.name) + (file.stored ? " · 서버에 보관됨" : " · 보관되지 않음");
    }).join("<br>");
  }

  function archiveRows(records, emptyText) {
    if (!records.length) return '<p class="empty">' + esc(emptyText) + "</p>";
    var me = currentUser().authorId;
    return records.map(function (record) {
      var withdraw = record.authorId === me && shareOpen(record)
        ? '<button type="button" class="text-btn" data-withdraw="' + esc(record.recordId) + '">공개 철회</button>'
        : "";
      var note = "";
      if (shownReason(record.reviewComment)) {
        var noteLabel = record.reviewAction === "unpublish" && record.status === "returned"
          ? "공개 중단 사유"
          : (record.status === "returned" ? "검토 의견" : "이전 검토 의견");
        note = '<p class="review-note">' + noteLabel + ": " + esc(record.reviewComment) + "</p>";
      }
      return '<article class="row-card"><span class="row-id">' + esc(record.recordId) + "</span><span><a href=\"#/card/" +
        esc(record.recordId) + '"><strong>' + esc(record.title) + "</strong></a><small>" +
        esc(phaseLabel(record)) + " · " + esc(categoryLabel(record)) + "</small>" + note +
        "</span><span class=\"row-actions\"><a href=\"#/trace?id=" +
        esc(record.recordId) + '">이어서 작성</a><a href="#/passport?id=' + esc(record.recordId) + '">공개 설정</a>' +
        withdraw + "</span></article>";
    }).join("");
  }

  function tagLine(tags) {
    tags = Array.isArray(tags) ? tags.filter(Boolean) : [];
    return tags.length ? tags.map(function (tag) { return "#" + tag; }).join(" ") : "미기록";
  }

  // 미리보기: 상세 화면과 같은 ①②③ 구조로 보여 준다.
  // scope === "passport"(공개 요청 전 마지막 단계)는 원본까지 모두, 그 외에는 공개 카드 모양 그대로.
  function previewBlocks(record) {
    var bits = [
      recordGroupLabel(record) || "소속 미기록",
      record.year || "연도 미기록",
      authorLabel(record)
    ];
    return '<article class="paper-doc detail-card"><span class="exp-tab">' + esc(categoryLabel(record) || "유형 미기록") + "</span>" +
      "<h1>" + esc(record.title || "제목 없음") + "</h1>" +
      '<p class="exp-meta">' + esc(bits.join(" · ")) + "</p>" +
      storyHtml(record, "h2") + "</article>";
  }

  function previewFromFields(record, fields) {
    var copy = cloneRecord(record);
    Object.keys(fields).forEach(function (key) { copy[key] = fields[key]; });
    copy.difficulty = "";
    copy.situation = "";
    return previewBlocks(copy);
  }

  // 예전 양식 기록(활동/어려움/배운 점)이고 아직 새 양식으로 저장하지 않은 것
  function isOldFormRecord(record) {
    return isLegacyStory(record) && ["action", "situation", "difficulty", "lesson"].some(function (key) { return !!traceComparable(record[key]); });
  }
  // 필수: 활동 개요, 문제 1의 내용·해결, 다시 한다면.
  // '배운 점'이 있는 예전 기록을 고치지 않고 공개 설정만 할 때는 예전처럼 개요와 문제 내용만 본다.
  var TRACE_REQUIRED_NAMES = ["활동 개요", "어떤 문제였나요", "어떻게 해결했나요", "다시 한다면"];
  function traceRequired(fields) {
    fields = fields || {};
    var first = (fields.problems && fields.problems.length ? fields.problems[0] : problemsOf(fields)[0]) || {};
    var need = [answerText(fields, "action"), first.what];
    if (!(fields.problems === undefined && traceComparable(fields.lesson))) need.push(first.how, fields.nextTime);
    var missing = TRACE_REQUIRED_NAMES.filter(function (name, i) { return i < need.length && !traceComparable(need[i]); });
    return { need: need.length, done: need.length - missing.length, missing: missing };
  }
  function traceComplete(fields) {
    var state = traceRequired(fields);
    return state.done === state.need;
  }
  function syncTraceRequired(form) {
    if (!form) return;
    var state = traceRequired(traceFields(form));
    document.getElementById("trace-next").disabled = state.done !== state.need;
    document.getElementById("trace-progress").textContent = "필수 항목 " + state.done + "/" + state.need + " 작성 완료" +
      (state.missing.length ? " · 남은 항목: " + state.missing.join(", ") : "");
    var add = document.getElementById("trace-add-problem");
    if (add) add.hidden = form.querySelectorAll(".problem").length >= PROBLEM_MAX;
  }
  function filledRow(label, value) {
    value = String(value || "").trim();
    return value ? infoRow(label, esc(value)) : "";
  }
  function traceFact(label, value, title) {
    value = String(value || "").trim();
    if (!value) return "";
    return '<div class="info-row' + (title ? " is-title" : "") + '"><strong>' + esc(label) + "</strong><p>" + esc(value) + "</p></div>";
  }
  function formFieldsHtml(record) {
    var values = record.formFields || null;
    if (!values) return filledRow("활동 내용", record.originalContent);
    return TEMPLATE_DISPLAY_KEYS.filter(function (item) { return values[item[0]]; }).map(function (item) {
      return infoRow(item[1], esc(values[item[0]]));
    }).join("") || filledRow("활동 내용", record.originalContent);
  }
  // PIP 버튼: 아이콘 + 이름 툴팁(모바일에서는 짧은 글자도 함께)
  var PIP_ICON_ASK = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c-5 0-9 3.4-9 7.6 0 2 .9 3.8 2.4 5.1l-.9 4.3 4.7-2c.9.2 1.8.3 2.8.3 5 0 9-3.4 9-7.7s-4-7.6-9-7.6z"/><path d="M9.6 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1.1.9-1.1 1.7"/><path d="M12 15.7h.01"/></svg>';
  var PIP_ICON_POLISH = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M10 3l1.9 5.6 5.6 1.9-5.6 1.9L10 18l-1.9-5.6-5.6-1.9 5.6-1.9z"/><path d="M18.5 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/></svg>';
  function pipAskButton(section) {
    if (!traceAiReady()) return "";
    return '<button type="button" class="icon-btn is-ask" data-pip-ask="' + section + '" aria-label="PIP에게 질문 받기" data-tip="PIP에게 질문 받기">' +
      PIP_ICON_ASK + '<span class="icon-btn-text">질문 받기</span></button>';
  }
  function pipPolishButton(label) {
    if (!traceAiReady()) return "";
    return '<button type="button" class="icon-btn is-polish" data-pip-polish="' + esc(label) + '" aria-label="다듬기: ' + esc(label) + '" data-tip="다듬기">' +
      PIP_ICON_POLISH + '<span class="icon-btn-text">다듬기</span></button>';
  }
  function fieldHead(id, labelHtml) {
    return '<div class="t-head"><label for="' + id + '">' + labelHtml + "</label></div>";
  }
  // 다듬기 버튼은 입력칸 안쪽 오른쪽 아래에 둔다.
  function withPolish(control, polishName) {
    var button = polishName ? pipPolishButton(polishName) : "";
    return button ? '<div class="t-box">' + control + button + "</div>" : control;
  }
  function sectionHead(number, title, tag) {
    return '<div class="q-head"><h2>' + title + (tag || "") + "</h2>" + pipAskButton(number) + "</div>" ;
  }
  function pipSayHtml(section) {
    return '<div class="pip-slot" id="pip-slot-' + section + '"></div><div class="pip-say" id="trace-pip-' + section + '" role="status" hidden><img src="assets/pip-ask.png" alt="PIP"><div class="pip-bubble"></div></div>';
  }
  function traceBox(name, label, value, placeholder, opts) {
    opts = opts || {};
    var id = "trace-q-" + name;
    var mark = opts.req ? ' <span class="req">필수</span>' : ' <span class="opt">선택</span>';
    if (opts.titled) mark = "";   // 칸 이름이 섹션 제목과 같으면 제목이 이름과 필수 표시를 맡는다.
    var control = opts.line
      ? '<input type="text" id="' + id + '" name="' + name + '" maxlength="200" value="' + esc(value) + '" placeholder="' + esc(placeholder) + '">'
      : '<textarea id="' + id + '" name="' + name + '" maxlength="4000" rows="' + (opts.rows || 3) + '" placeholder="' + esc(placeholder) + '">' + esc(value) + "</textarea>";
    return '<div class="t-field' + (opts.titled ? " is-titled" : "") + '">' + fieldHead(id, label + mark) + withPolish(control, opts.polish) + "</div>";
  }
  var problemUid = 0;
  function problemBlockHtml(problem, index) {
    var first = index === 0;
    var uid = ++problemUid;
    return '<fieldset class="problem"><legend>문제 ' + (index + 1) + "</legend>" +
      (first ? "" : '<button type="button" class="file-x problem-x" data-remove-problem aria-label="이 문제 삭제">×</button>') +
      '<p class="t-label">문제 유형 <small>여러 개 고를 수 있어요</small></p><div class="tag-pick" role="group" aria-label="문제 유형">' +
      PROBLEM_TAGS.map(function (tag) {
        return '<label class="tag-chip"><input type="checkbox" data-tag value="' + esc(tag) + '"' + (problem.tags.indexOf(tag) !== -1 ? " checked" : "") + "><span>" + esc(tag) + "</span></label>";
      }).join("") + "</div>" +
      PROBLEM_FIELDS.map(function (field) {
        var mark = first && field[0] !== "result" ? ' <span class="req">필수</span>' : "";
        var id = "trace-p" + uid + "-" + field[0];
        var polish = field[0] === "result" ? "" : (field[0] === "what" ? "문제" : "해결");
        return '<div class="t-field">' + fieldHead(id, field[1].replace(/\s*\((.*)\)$/, " <small>$1</small>") + mark) + withPolish('<textarea id="' + id + '" data-field="' + field[0] + '" maxlength="2000" rows="2" placeholder="' + esc(field[2]) + '">' + esc(problem[field[0]]) + "</textarea>", polish) + "</div>";
      }).join("") + "</fieldset>";
  }
  function emptyProblem() { return { tags: [], what: "", how: "", result: "" }; }
  function addProblem() {
    var list = document.getElementById("trace-problems");
    var count = list.querySelectorAll(".problem").length;
    if (count >= PROBLEM_MAX) return;
    list.insertAdjacentHTML("beforeend", problemBlockHtml(emptyProblem(), count));
    syncTraceRequired(document.getElementById("trace-form"));
  }
  function removeProblem(button) {
    var box = button.closest(".problem");
    var written = Array.prototype.some.call(box.querySelectorAll("textarea"), function (t) { return t.value.trim(); });
    if (written && !window.confirm("이 문제에 적은 내용을 지울까요?")) return;
    box.parentNode.removeChild(box);
    Array.prototype.forEach.call(document.querySelectorAll("#trace-problems .problem legend"), function (legend, i) {
      legend.textContent = "문제 " + (i + 1);
    });
    syncTraceRequired(document.getElementById("trace-form"));
  }
  function keyQuestionsEditorHtml(list) {
    if (!list.length) return "";
    return '<h2>자료로 알아보기</h2><p class="field-hint">PIP이 자료에서 찾은 질문과 답이에요. 확인하고 고친 뒤 저장해 주세요.</p>' +
      list.map(function (item, i) {
        return '<div class="kq"><input type="text" data-kq="q" maxlength="200" aria-label="질문 ' + (i + 1) + '" value="' + esc(item.q) + '">' +
          '<textarea data-kq="a" maxlength="600" rows="2" aria-label="답 ' + (i + 1) + '">' + esc(item.a) + "</textarea>" +
          '<button type="button" class="text-btn" data-kq-remove>이 질문 빼기</button></div>';
      }).join("");
  }
  function traceFormHtml(record) {
    var problems = problemsOf(record);
    if (!problems.length) problems = [emptyProblem()];
    var overview = answerText(record, "action");
    var missing = isAiMissingHint(overview);
    // 자료 핵심 요약은 첨부파일이 있을 때만. (이미 적힌 값은 지워지지 않게 계속 보여 준다)
    var showSummary = !!(Array.isArray(record.attachments) && record.attachments.length) || !!textOf(record, "summary");
    var moreOpen = !!(textOf(record, "myRole") || textOf(record, "period") || textOf(record, "output"));
    return '<section class="q-block" data-section="1">' + sectionHead(1, "① 활동 개요", ' <span class="req">필수</span> <span class="q-tag">첨부파일이 있으면 PIP이 채워요</span>') + pipSayHtml(1) +
      traceBox("action", "활동 개요", missing ? "" : overview, "ex. 팀원 4명과 장흥군의 인구·주거 현황을 조사하고, 노후주택과 문학 자원을 잇는 ‘문학 창작 플랫폼’ 정책을 제안함.", { req: true, rows: 4, polish: "활동 개요", titled: true }) +
      '<p class="ai-missing" id="trace-missing-action"' + (missing ? "" : " hidden") + ">" + esc(AI_MISSING_HINT) + "</p>" +
      (showSummary ? traceBox("summary", "자료 핵심 요약 <small>3줄 이내</small>", textOf(record, "summary"), "ex. 빈집 비율과 문학관 방문객 수를 근거로 창작 거주 공간을 제안한 12쪽 보고서.", { rows: 3, polish: "자료 핵심 요약" }) : "") +
      '<details class="more-fields" id="trace-more"' + (moreOpen ? " open" : "") + '><summary>+ 더 적기 <small>내 역할 · 기간·인원 · 결과물·성과</small></summary>' +
      traceBox("myRole", "내 역할", textOf(record, "myRole"), "ex. 자료 조사 담당, 발표", { line: true }) +
      traceBox("period", "기간·인원", textOf(record, "period"), "ex. 2025년 3~5월, 4명", { line: true }) +
      traceBox("output", "결과물·성과", textOf(record, "output"), "예) 제안서 20쪽, 장려상 수상, 참가자 31명", { line: true }) +
      "</details>" +
      "</section>" +
      '<section class="q-block" data-section="2">' + sectionHead(2, "② 문제와 해결") + pipSayHtml(2) +
      '<div id="trace-problems">' + problems.slice(0, PROBLEM_MAX).map(problemBlockHtml).join("") + "</div>" +
      '<button type="button" class="btn btn-line" id="trace-add-problem">+ 문제 추가 (최대 3개)</button>' +
      "</section>" +
      '<section class="q-block" data-section="3">' + sectionHead(3, "③ 다음 사람을 위한 조언") + pipSayHtml(3) +
      (textOf(record, "lesson") ? '<p class="trace-old-lesson">예전에 쓴 배운 점: ' + esc(textOf(record, "lesson")) + "</p>" +
        '<input type="hidden" name="lesson" value="' + esc(textOf(record, "lesson")) + '">' : "") +
      traceBox("nextTime", "다시 한다면 이렇게 할 거예요", textOf(record, "nextTime"), "ex. 첫 주에 군청 담당 부서부터 확인하고, 조사 항목을 나눠 맡을 거예요.", { req: true, polish: "다시 한다면" }) +
      traceBox("resources", "도움 된 자료·도구·연락처", textOf(record, "resources"), "ex. 국가통계포털(KOSIS), 장흥군청 인구정책팀 대표 번호", {}) +
      '<p class="field-hint">다른 사람의 개인 연락처는 본인 동의 없이 적지 마세요.</p>' +
      "</section>" +
      '<div class="q-block kq-edit" id="trace-kq">' + keyQuestionsEditorHtml(cleanKeyQuestions(record.keyQuestions)) + "</div>";
  }

  function renderTrace(params) {
    var root = document.getElementById("trace-root");
    var id = params.get("id") || "";
    var record = findRecord(id);
    var user = currentUser();
    if (record && record.authorId === user.authorId && !isClubActivityRecord(record)) {
      root.innerHTML = '<div class="flow"><header class="flow-head"><p class="badge">P-TRACE</p><h1 class="script flow-title" lang="en">Beyond the record.</h1><p>너울, WHY NOT, 행아웃 활동 기록만 이 화면에서 엽니다. 그 밖 기록은 삭제하지 않고 이 브라우저에 그대로 두었습니다.</p></header><p><a class="btn btn-line" href="#/archive">MY ARCHIVE</a></p></div>';
      return;
    }
    if (!record || record.authorId !== user.authorId) {
      root.innerHTML = '<div class="flow"><header class="flow-head"><p class="badge">P-TRACE</p><h1 class="script flow-title" lang="en">Beyond the record.</h1><p>정리할 내 기록을 고르세요.</p></header>' +
        recordLinks(managedRecords(), "아직 올린 활동자료가 없습니다. 기록 화면에서 동아리 인증 후 남길 수 있습니다.") + "</div>";
      return;
    }
    root.innerHTML =
      '<div class="flow">' +
      stepperHtml(2, record.recordId) +
      '<div class="flow-head"><p class="badge">P-TRACE</p><h1 class="script flow-title" lang="en">Beyond the record.</h1><p>기록 속에 담긴 나만의 경험을 발견해 보세요.</p></div>' +
      '<form id="trace-form" data-id="' + esc(record.recordId) + '" novalidate>' +
      '<div class="trace-layout"><article class="flow-card trace-facts"><h2>기존 활동 기록</h2>' +
      traceFact("활동명", record.title, true) +
      traceFact("활동유형", record.category ? categoryLabel(record) : "") +
      traceFact("활동연도", record.year ? (String(record.year).indexOf("년") === -1 ? record.year + "년" : record.year) : "") +
      traceFact("소속 동아리", recordGroupLabel(record)) +
      (String(record.originalContent || "").trim() ? '<div class="info-row is-content"><strong>활동 내용</strong><p>' + esc(record.originalContent) + "</p></div>" : "") +
      traceFilesHtml(record) +
      '</article><div class="flow-card">' +
      '<h2>경험 돌아보기</h2><p class="trace-guide">이 활동을 처음 접하는 학우가 읽는다고 생각하고 적어 주세요.<br>무엇이 어려웠고 어떻게 풀었는지가 가장 큰 도움이 돼요.</p>' +
      (traceAiReady() ? '<div class="trace-tips">' +
        '<p class="tip-row"><span class="guide-icon is-ask" aria-hidden="true">' + PIP_ICON_ASK + '</span><span><strong>질문 받기</strong> : PIP이 빠진 부분을 질문해줘요</span></p>' +
        '<p class="tip-row"><span class="guide-icon is-polish" aria-hidden="true">' + PIP_ICON_POLISH + '</span><span><strong>다듬기</strong> : 쓴 문장을 깔끔하게 다듬어줘요</span></p>' +
        '<p class="tip-note">버튼을 누르면 쓴 내용이 AI에게 전달되니, 이름·연락처 같은 개인정보는 빼고 적어 주세요.</p></div>' : "") +
      traceAiHtml(record) +
      (isOldFormRecord(record) ? '<p class="trace-old-note">새 양식으로 바뀌었어요. 빈칸을 채워주세요</p>' : "") +
      traceFormHtml(record) +
      "</div></div>" +
      '<p id="trace-progress" class="muted" aria-live="polite"></p><p id="trace-status" role="status"></p>' +
      '<div class="trace-actions"><button type="button" class="btn btn-line" id="trace-back">← 이전 단계</button>' +
      '<div class="trace-actions-right"><button type="button" class="btn btn-line" id="trace-save">임시저장</button>' +
      '<button type="button" class="btn btn-line" id="trace-preview">미리보기</button>' +
      '<button type="button" class="btn btn-blue" id="trace-next">다음 단계로 <span aria-hidden="true">→</span></button></div></div></form></div>';
    syncTraceRequired(document.getElementById('trace-form'));
    runTraceAi();
  }

  // V5: P-TRACE 왼쪽 기존 활동 기록에 첨부한 파일을 보여 주고 바로 열 수 있게 한다.
  function traceFilesHtml(record) {
    var files = Array.isArray(record.attachments) ? record.attachments : [];
    if (!files.length) return "";
    return infoRow("첨부파일", files.map(function (file) {
      return file.stored
        ? '<button type="button" class="text-btn" data-download-file="' + esc(file.fileId) + '" data-record="' + esc(record.recordId) + '">' + esc(file.name) + " 열기</button>"
        : esc(file.name) + ' <small class="muted">(보관되지 않음)</small>';
    }).join("<br>") + '<span class="field-hint" id="detail-file-status" role="status"></span>');
  }

  // AI 초안: 1단계에서 동의한 기록은 2단계에 들어오면 비어 있는 칸만 자동으로 채운다.
  var traceAiJobs = {};
  function traceAiReady() { return typeof window.PINFINITE_AI_DRAFT === "function"; }
  // AI는 첨부파일이 있고 동의한 기록만 부른다.
  function traceAiConsent(record) { return (record.attachmentAiConsent === true || record.aiConsent === true) && storedFiles(record).length > 0; }
  function traceAiHtml() {
    return '<div class="ai-draft" id="trace-ai"><div class="ai-wait-host" id="trace-ai-wait"></div><div class="ai-line"><p class="ai-note" id="trace-ai-note" role="status"></p></div>' +
      '<p class="field-hint" id="trace-ai-skipped" role="status" hidden></p></div>';
  }
  // AI에 보낼 첨부파일: 최대 3개, 합계 12MB
  var AI_MAX_FILES = 3;
  var AI_MAX_BYTES = 12 * 1024 * 1024;
  var AI_MIME = {
    pdf: "application/pdf",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    hwpx: "application/hwp+zip",
    png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp"
  };
  function aiMime(meta) {
    var ext = String(meta.name || "").split(".").pop().toLowerCase();
    return AI_MIME[ext] || meta.mime || "application/octet-stream";
  }
  function blobBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result).replace(/^data:[^,]*,/, "")); };
      reader.onerror = function () { reject(reader.error); };
      reader.readAsDataURL(blob);
    });
  }
  function aiFilePlan(record) {
    var plan = { send: [], over: [] };
    if (!cloud.on) return plan;
    var allowed = Array.isArray(record.attachmentAiFileIds) ? record.attachmentAiFileIds : [];
    var total = 0;
    storedFiles(record).forEach(function (meta) {
      if (allowed.length && allowed.indexOf(meta.fileId) === -1) return;
      var size = Number(meta.size) || 0;
      if (plan.send.length >= AI_MAX_FILES || total + size > AI_MAX_BYTES) { plan.over.push(meta.name); return; }
      total += size;
      plan.send.push(meta);
    });
    return plan;
  }
  // 로그인한 학생의 권한으로 Storage에서 내려받아 base64로 바꾼다.
  function aiLoadFiles(record, metas) {
    var failed = [];
    return Promise.all(metas.map(function (meta) {
      var path = meta.path || (record.authorId + "/" + record.recordId + "/" + meta.fileId);
      return cloud.client.storage.from("attachments").download(path).then(function (res) {
        if (res.error || !res.data) throw res.error || new Error("no file");
        return blobBase64(res.data);
      }).then(function (data) {
        return { name: meta.name, mimeType: aiMime(meta), data: data };
      }).catch(function () { failed.push(meta.name); return null; });
    })).then(function (list) {
      return { files: list.filter(Boolean), failed: failed };
    });
  }

  // 기다리는 박스(첨부파일 초안 · 질문 받기 · 다듬기 공통).
  // 시간은 AI 요청을 보낸 때부터 실제 초로 센다. 0·8·18·30초에 문구가 바뀌고, 90초가 지나면 요청을 포기한다.
  var AI_STEP_AT = [0, 8000, 18000, 30000];
  var AI_SLOW_MS = 30000;
  var AI_TIMEOUT_MS = 90000;
  var PIP_WAIT = {
    draft: {
      cls: "is-draft",
      steps: ["PIP이 자료를 읽고 있어요", "핵심 내용을 뽑고 있어요", "질문 칸에 맞게 정리하고 있어요", "거의 다 됐어요"],
      failTitle: "PIP이 정리를 마치지 못했어요", failSub: "다시 시도하거나, 질문 칸에 직접 작성해 주세요."
    },
    question: {
      cls: "is-question",
      steps: ["PIP이 쓴 내용을 읽고 있어요", "빠진 부분을 찾고 있어요", "질문을 고르고 있어요", "거의 다 됐어요"],
      failTitle: "PIP이 질문을 만들지 못했어요", failSub: "다시 시도하거나, 생각나는 대로 직접 적어 주세요."
    },
    polish: {
      cls: "is-polish",
      steps: ["PIP이 문장을 읽고 있어요", "맞춤법을 살피고 있어요", "문장을 다듬고 있어요", "거의 다 됐어요"],
      failTitle: "PIP이 문장을 다듬지 못했어요", failSub: "다시 시도하거나, 쓴 문장 그대로 두어도 괜찮아요."
    }
  };
  var pipWaitTimers = {};   // 박스 id별 타이머 (섹션마다 따로)
  var pipRetries = {};      // 박스 id별 [다시 시도] 동작

  function pipWaitStop(id) {
    window.clearInterval(pipWaitTimers[id]);
    delete pipWaitTimers[id];
    var box = document.getElementById(id);
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }
  function pipWaitStart(slot, kind, id, started) {
    pipWaitStop(id);
    if (!slot) return;
    var conf = PIP_WAIT[kind];
    slot.innerHTML = '<div class="pip-loading ' + conf.cls + '" id="' + id + '" role="status">' +
      '<div class="pip-loading-run"><div class="pip-loading-figure"><img class="pip-bounce" src="assets/pip-ask.png" alt=""><div class="pip-shadow" aria-hidden="true"></div></div>' +
      '<div><p class="pip-loading-msg"><span class="pip-wait-text"></span><span class="pip-dots" aria-hidden="true"></span></p>' +
      '<p class="pip-loading-sub">보통 10~30초 걸려요</p>' +
      '<p class="pip-loading-late" hidden>평소보다 오래 걸리고 있어요. 조금만 더 기다려 주세요.</p></div></div></div>';
    function paint() {
      var box = document.getElementById(id);
      if (!box) { window.clearInterval(pipWaitTimers[id]); delete pipWaitTimers[id]; return; }
      var passed = Date.now() - started, step = 0;
      AI_STEP_AT.forEach(function (at, i) { if (passed >= at) step = i; });
      var text = box.querySelector(".pip-wait-text");
      if (text.textContent !== conf.steps[step]) text.textContent = conf.steps[step];
      box.querySelector(".pip-loading-late").hidden = passed < AI_SLOW_MS;
    }
    paint();
    pipWaitTimers[id] = window.setInterval(paint, 500);
  }
  function pipWaitFail(slot, kind, id, retry) {
    pipWaitStop(id);
    if (!slot) return;
    var conf = PIP_WAIT[kind];
    pipRetries[id] = retry;
    slot.innerHTML = '<div class="pip-loading pip-loading-fail ' + conf.cls + '" id="' + id + '" role="alert">' +
      '<p class="pip-loading-msg">' + conf.failTitle + '</p><p class="pip-loading-sub">' + conf.failSub + '</p>' +
      '<button type="button" class="btn btn-line" data-pip-retry="' + id + '">다시 시도</button></div>';
  }
  function pipLock(selector, on) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (button) { button.disabled = on; });
  }
  function aiWithTimeout(work) {
    return new Promise(function (resolve, reject) {
      var timer = window.setTimeout(function () { reject(new Error("timeout")); }, AI_TIMEOUT_MS);
      work.then(function (value) { window.clearTimeout(timer); resolve(value); },
        function (err) { window.clearTimeout(timer); reject(err); });
    });
  }

  function runTraceAi() {
    var form = document.getElementById("trace-form");
    var record = form ? findRecord(form.getAttribute("data-id")) : null;
    var note = document.getElementById("trace-ai-note");
    if (!record || !note || !traceAiReady() || !traceAiConsent(record) || !canRecord()) return;
    var written = traceFields(form);
    if (isOldFormRecord(record)) return;
    if (written.action && written.problems[0] && written.problems[0].what && (written.nextTime || written.lesson)) return;
    var id = record.recordId;
    var payload = {
      title: record.title || "", category: categoryLabel(record), year: String(record.year || ""),
      group: recordGroupLabel(record) || "", content: record.originalContent || "",
      attachments: storedFiles(record).map(function (f) { return { name: f.name, type: f.mime || "" }; })
    };
    var plan = aiFilePlan(record);
    // 화면이 다시 그려져도 같은 내용으로 두 번 부르지 않는다.
    var key = currentUser().authorId + "|" + id + "|" + JSON.stringify(payload) + "|" + plan.send.map(function (f) { return f.fileId; }).join();
    if (!traceAiJobs[key]) {
      // 빈칸만 채우도록, 이미 쓴 칸을 함께 보낸다. (서버가 mode를 모르면 예전처럼 동작)
      var first = written.problems[0] || emptyProblem();
      payload.mode = "draft";
      payload.filled = {
        action: written.action, summary: written.summary, myRole: written.myRole, period: written.period, output: written.output,
        difficulty: first.what, how: first.how, result: first.result, nextTime: written.nextTime, lesson: written.lesson
      };
      var work = aiLoadFiles(record, plan.send).then(function (loaded) {
        if (loaded.files.length) payload.files = loaded.files;
        return window.PINFINITE_AI_DRAFT(payload).then(function (out) {
          if (!out) throw new Error("empty draft");
          return { out: out, failed: loaded.failed };
        });
      });
      var made = { started: Date.now() };
      // 실패하거나 시간이 넘으면 남은 작업을 지워서 다시 시도할 수 있게 한다.
      made.promise = aiWithTimeout(work).catch(function (err) {
        if (traceAiJobs[key] === made) delete traceAiJobs[key];
        throw err;
      });
      traceAiJobs[key] = made;
    }
    var job = traceAiJobs[key];
    pipWaitStart(document.getElementById("trace-ai-wait"), "draft", "pip-wait-draft", job.started);
    function current() {
      var now = document.getElementById("trace-form");
      return now && now.getAttribute("data-id") === id ? now : null;
    }
    job.promise.then(function (result) {
      var now = current();
      if (!now) return;
      pipWaitStop("pip-wait-draft");
      var out = result.out;
      var full = Array.isArray(out.keyQuestions);   // 새 서버 함수의 응답
      var filled = 0, asked = 0;
      function fill(el, value) {
        var text = String(value || "").trim();
        if (!el || el.value.trim() || !text || isAiMissingHint(text)) return;
        el.value = cardPhrase(text).slice(0, el.maxLength > 0 ? el.maxLength : 4000);
        el.classList.add("is-ai-filled");
        filled += 1;
      }
      function problemField(name) { return now.querySelector('.problem [data-field="' + name + '"]'); }
      var box = now.elements.action;
      var text = String(out.action || "").trim();
      var missing = !text || isAiMissingHint(text);
      fill(box, text);
      var missNote = document.getElementById("trace-missing-action");
      if (full) {
        ["summary", "myRole", "period", "output", "nextTime", "lesson"].forEach(function (name) { fill(now.elements[name], out[name]); });
        var what = problemField("what");
        if (what && !what.value.trim()) {
          fill(what, out.difficulty);
          if (what.value.trim()) { fill(problemField("how"), out.how); fill(problemField("result"), out.result); }
        }
        var more = document.getElementById("trace-more");
        if (more && ["myRole", "period", "output"].some(function (name) { return now.elements[name].value.trim(); })) more.open = true;
        var editor = document.getElementById("trace-kq");
        var saved = findRecord(id);
        if (editor && !editor.querySelector(".kq") && saved && saved.keyQuestions === undefined) editor.innerHTML = keyQuestionsEditorHtml(cleanKeyQuestions(out.keyQuestions));
        if (missNote) missNote.hidden = true;
        [box, now.elements.summary, what, problemField("how"), now.elements.nextTime].forEach(function (el) {
          var field = el && !el.value.trim() && el.closest(".t-field");
          if (field && !field.querySelector(".pip-miss")) field.insertAdjacentHTML("beforeend", '<p class="pip-miss">자료에 없는 내용이에요. 질문 받기를 눌러보세요.</p>');
        });
      } else if (missNote) missNote.hidden = !(box && !box.value.trim() && missing);
      // 팔로업: 어려움 → ②, 배운 점 → ③ 아래에 질문으로만 보여 준다. 대신 써 주지 않는다.
      [["difficulty", 2, problemField("what")], ["lesson", 3, now.elements.nextTime]].forEach(function (pair) {
        var follow = document.getElementById("trace-pip-" + pair[1]);
        var ask = out.followups && String(out.followups[pair[0]] || "").trim();
        if (full && pair[2] && pair[2].value.trim()) ask = "";
        if (!follow || !ask) return;
        follow.hidden = false;
        follow.querySelector(".pip-bubble").textContent = ask;
        asked += 1;
      });
      syncTraceRequired(now);
      document.getElementById("trace-ai-note").textContent = filled ? "PIP이 빈칸을 채웠어요. 노란 칸을 확인하고 고쳐 주세요." : (asked ? "PIP이 ②·③ 아래에 질문을 남겼어요." : "");
      var lines = [];
      var skipped = Array.isArray(out.skipped) ? out.skipped.filter(Boolean) : [];
      if (skipped.length) lines.push(skipped.join(", ") + " 파일은 형식 때문에 읽지 못했어요");
      if (result.failed.length) lines.push(result.failed.join(", ") + " 파일은 내려받지 못해 읽지 못했어요");
      if (plan.over.length) lines.push(plan.over.join(", ") + " 파일은 3개·12MB 제한 때문에 읽지 않았어요");
      var small = document.getElementById("trace-ai-skipped");
      small.hidden = !lines.length;
      small.textContent = lines.join(" · ");
    }).catch(function () {
      if (!current()) return;
      pipWaitFail(document.getElementById("trace-ai-wait"), "draft", "pip-wait-draft", runTraceAi);
    });
  }

  // PIP에게 질문 받기 · 다듬기. 같은 칸 내용이 안 바뀌었으면 다시 부르지 않고 이전 결과를 보여 준다.
  var pipCache = {};
  function pipCall(key, payload, pick) {
    if (!pipCache[key]) {
      pipCache[key] = aiWithTimeout(window.PINFINITE_AI_DRAFT(payload)).then(function (out) {
        var value = pick(out);
        if (!value) throw new Error("empty");
        return value;
      }).catch(function (err) { delete pipCache[key]; throw err; });
    }
    return pipCache[key];
  }
  function pipWritten(form, section) {
    var f = traceFields(form), lines = [];
    function add(label, value) { if (value) lines.push(label + ": " + value); }
    add("활동 개요", f.action);
    if (section === 1) {
      add("자료 핵심 요약", f.summary); add("내 역할", f.myRole); add("기간·인원", f.period); add("결과물·성과", f.output);
    } else {
      f.problems.forEach(function (p, i) {
        add("문제 " + (i + 1) + " 유형", p.tags.join(", ")); add("문제 " + (i + 1), p.what); add("해결", p.how); add("결과", p.result);
      });
    }
    if (section === 3) { add("다시 한다면", f.nextTime); add("배운 점", f.lesson); add("도움 된 자료", f.resources); }
    return lines.join("\n");
  }
  function pipAsk(button) {
    var form = document.getElementById("trace-form");
    var record = form ? findRecord(form.getAttribute("data-id")) : null;
    if (!record || button.disabled) return;
    var section = Number(button.getAttribute("data-pip-ask"));
    var hint = button.closest(".pip-short-hint");
    if (hint && hint.parentNode) hint.parentNode.removeChild(hint);
    var payload = {
      mode: "questions", section: section, title: record.title || "", category: categoryLabel(record),
      year: String(record.year || ""), group: recordGroupLabel(record) || "", written: pipWritten(form, section)
    };
    var waitId = "pip-wait-q-" + section;
    var lock = '[data-pip-ask="' + section + '"]';
    function run() {
      var slot = document.getElementById("pip-slot-" + section);
      var say = document.getElementById("trace-pip-" + section);
      if (!slot || !say) return;
      pipLock(lock, true);
      say.hidden = true;
      pipWaitStart(slot, "question", waitId, Date.now());
      pipCall(record.recordId + "|q|" + section + "|" + payload.written, payload, function (out) {
        var list = out && Array.isArray(out.questions) ? out.questions.filter(Boolean) : [];
        return list.length ? list : null;
      }).then(function (list) {
        pipWaitStop(waitId);
        var now = document.getElementById("trace-pip-" + section);
        if (!now) return;
        now.querySelector(".pip-bubble").innerHTML = "<p>이런 점을 더 적어 주면 좋아요.</p><ul>" + list.map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ul>";
        now.hidden = false;
      }, function () {
        pipWaitFail(document.getElementById("pip-slot-" + section), "question", waitId, run);
      }).then(function () { pipLock(lock, false); });
    }
    run();
  }
  function polishCardHtml(body, withTitle, applyable) {
    return '<div class="polish-card" role="status">' + (withTitle ? '<p class="polish-card-title">✦ 다듬은 문장</p>' : "") +
      '<p class="polish-text">' + esc(body) + '</p><div class="polish-actions">' +
      (applyable ? '<button type="button" class="btn polish-apply" data-polish-apply>적용</button><button type="button" class="btn polish-keep" data-polish-keep>그대로 두기</button>'
        : '<button type="button" class="btn polish-apply" data-polish-keep>확인</button>') + "</div></div>";
  }
  function pipPolish(button) {
    var form = document.getElementById("trace-form");
    var record = form ? findRecord(form.getAttribute("data-id")) : null;
    var field = button.closest(".t-field");
    var box = field && field.querySelector("textarea");
    if (!record || !box || button.disabled) return;
    var text = box.value.trim();
    var name = button.getAttribute("data-pip-polish");
    var slot = field.querySelector(".pip-slot");
    if (!slot) {
      field.insertAdjacentHTML("beforeend", '<div class="pip-slot"></div>');
      slot = field.querySelector(".pip-slot");
    }
    if (!text) { slot.innerHTML = polishCardHtml("먼저 내용을 적어 주면 다듬어 드릴게요.", false, false); return; }
    var waitId = "pip-wait-p-" + box.id;
    function run() {
      if (!document.body.contains(slot)) return;
      button.disabled = true;
      pipWaitStart(slot, "polish", waitId, Date.now());
      pipCall(record.recordId + "|p|" + name + "|" + text, { mode: "polish", field: name, text: text }, function (out) {
        return String(out && out.polished || "").trim();
      }).then(function (polished) {
        pipWaitStop(waitId);
        if (!document.body.contains(slot) || box.value.trim() !== text) return;   // 그 사이 고쳐 썼으면 결과를 버린다
        slot.innerHTML = polished === text ? polishCardHtml("더 다듬을 부분이 없어요.", true, false) : polishCardHtml(polished, true, true);
      }, function () {
        if (document.body.contains(slot)) pipWaitFail(slot, "polish", waitId, run);
      }).then(function () { button.disabled = false; });
    }
    run();
  }
  function closePolish(button, apply) {
    var field = button.closest(".t-field");
    var view = field.querySelector(".polish-card");
    var box = field.querySelector("textarea");
    if (apply) {
      box.value = view.querySelector(".polish-text").textContent.slice(0, box.maxLength > 0 ? box.maxLength : 4000);
      box.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (view.parentNode) view.parentNode.removeChild(view);
    box.focus();
  }

  // 글이 짧을 때 귀띔: 다른 섹션으로 넘어갈 때, 방금 떠난 섹션의 글자 수(공백 제외)가 1~49자면 한 번만 띄운다. AI는 부르지 않는다.
  var SHORT_MIN = 50;
  function sectionChars(section) {
    var total = 0;
    Array.prototype.forEach.call(section.querySelectorAll('input[type="text"], textarea'), function (el) {
      total += el.value.replace(/\s/g, "").length;
    });
    return total;
  }
  function maybeShortHint(section) {
    if (!section || !traceAiReady() || section.getAttribute("data-short-done")) return;
    var count = sectionChars(section);
    if (count < 1 || count >= SHORT_MIN) return;
    if (section.querySelector("[data-pip-ask]:disabled")) return;
    section.setAttribute("data-short-done", "1");
    section.insertAdjacentHTML("beforeend", '<div class="pip-short-hint" role="status"><span>조금 짧은 것 같아요. 빠진 부분을 PIP이 물어봐 줄까요?</span>' +
      '<button type="button" class="pip-short-btn" data-pip-ask="' + section.getAttribute("data-section") + '">질문 받기</button></div>');
  }

  function infoRow(label, html) {
    return '<div class="info-row"><strong>' + label + "</strong><p>" + html + "</p></div>";
  }

  // 3단계 미리보기: 다른 학생이 팝업에서 보게 될 모양 그대로 (익명이면 서버가 Q&A·첨부파일을 주지 않는다)
  function passportPreviewHtml(record, visibility, anon, shareFiles) {
    var copy = cloneRecord(record);
    copy.visibility = visibility;
    copy.anonymous = anon && visibility !== "private";
    copy.fileShareConsent = shareFiles && visibility !== "private" && !copy.anonymous;
    if (copy.anonymous) { copy.attachments = []; copy.keyQuestions = []; }
    return cardModalHtml(copy, true, { page: true });
  }

  function passportFinalLabel(visibility, record) {
    return visibility === "private" ? "기록 완료하기" : (visibility === "club" && !heldByAdmin(record) ? "동아리에 공개하기" : "공개 검토 요청하기");
  }
  function passportScopeNote(record, visibility) {
    if (visibility === "club" && heldByAdmin(record)) return "관리자가 승인한 뒤 " + (recordGroupLabel(record) || "이 동아리") + " 소속 계정에게 보여요.";
    if (visibility === "club") return "바로 공개돼요. " + (recordGroupLabel(record) || "이 동아리") + " 소속 계정만 볼 수 있어요.";
    if (visibility === "department") return "관리자가 승인한 뒤 행정학과 구성원이 라이브러리에서 볼 수 있습니다.";
    return "작성자만 이 기록을 볼 수 있습니다.";
  }

  function renderPassport(params) {
    var root = document.getElementById("passport-root");
    var id = params.get("id") || "";
    var record = findRecord(id);
    var user = currentUser();
    if (record && record.authorId === user.authorId && !isClubActivityRecord(record)) {
      root.innerHTML = '<div class="flow"><header class="flow-head"><p class="badge">P-PASSPORT</p><h1 class="script flow-title" lang="en">Pass it forward.</h1><p>너울, WHY NOT, 행아웃 활동 기록만 이 화면에서 엽니다. 그 밖 기록은 삭제하지 않고 이 브라우저에 그대로 두었습니다.</p></header><p><a class="btn btn-line" href="#/archive">MY ARCHIVE</a></p></div>';
      return;
    }
    if (!record || record.authorId !== user.authorId) {
      root.innerHTML = '<div class="flow"><header class="flow-head"><p class="badge">P-PASSPORT</p><h1 class="script flow-title" lang="en">Pass it forward.</h1><p>공개 설정을 볼 내 기록을 고르세요.</p></header>' +
        archiveRows(managedRecords(), "설정할 기록이 없습니다.") + "</div>";
      return;
    }
    if (passportNotice && passportNotice.id === record.recordId) {
      var doneCopy = {
        private: "소중한 경험 하나를 남겼어요!",
        club: "동아리원에게 공개했어요!",
        clubReview: "동아리 공개 검토를 요청했어요!",
        department: "공개 검토 요청이 완료되었어요!"
      };
      root.innerHTML = '<div class="flow">' + stepperHtml(3, record.recordId) +
        '<div class="flow-card success-sheet"><img src="assets/pip-handoff.png" alt="자료를 전달하는 PIP"><div><h2>' +
        (doneCopy[passportNotice.kind] || doneCopy.private) + "</h2><p>" + esc(record.title) +
        '</p><div class="hero-actions"><a class="btn btn-blue" href="#/archive">내 기록으로 이동</a>' +
        '<a class="btn btn-line" href="#/library">라이브러리 둘러보기</a></div></div></div></div>';
      return;
    }
    var draft = record.passportDraft || null;
    var visibility = draft && draft.visibility ? draft.visibility : (record.visibility || "private");
    if (["private", "club", "department"].indexOf(visibility) === -1) visibility = "private";
    if (visibility === "club" && !record.groupId) visibility = "private";
    var authorOn = draft ? draft.authorVerified === true : record.authorVerified === true;
    var shareOn = draft ? draft.shareConsent === true : record.shareConsent === true;
    var rightsOn = draft ? draft.rightsConfirmed === true : record.rightsConfirmed === true;
    var hasFiles = storedFiles(record).length > 0;
    var anonOn = draft ? draft.anonymous === true : record.anonymous === true;
    var fileShareOn = draft ? draft.fileShareConsent === true : record.fileShareConsent === true;
    var clubAllowed = !!record.groupId;
    var finalLabel = passportFinalLabel(visibility, record);
    var ready = traceComplete(record) && authorOn && (visibility === "private" || (shareOn && rightsOn)) && (visibility !== "club" || clubAllowed);
    root.innerHTML = '<div class="flow">' + stepperHtml(3, record.recordId) +
      '<div class="flow-head-row"><div><p class="badge">P-PASSPORT</p><h1 class="script flow-title" lang="en">Pass it forward.</h1><p>나의 경험을 확인하고 공유 방법을 선택해 보세요.</p></div>' +
      '<img class="flow-pip" src="assets/pip-handoff.png" alt="자료를 전달하는 PIP"></div>' +
      '<form id="passport-form" data-id="' + esc(record.recordId) + '" data-scope="' + esc(visibility) + '" novalidate>' +
      '<div class="trace-layout passport-layout"><article class="passport-summary"><div class="card-tools"><p class="muted">' +
      esc(phaseLabel(record)) + '</p><a class="btn btn-line" href="#/trace?id=' +
      esc(record.recordId) + '">수정하기</a></div>' +
      '<p class="passport-preview-note">다른 학생에게 이렇게 보여요.</p>' +
      '<div class="passport-card" id="passport-preview">' + passportPreviewHtml(record, visibility, anonOn, fileShareOn) + "</div>" +
      '</article><aside class="flow-card"><h2>작성자 확인</h2><label class="check"><input type="checkbox" name="authorVerified"' +
      (authorOn ? " checked" : "") + '><span>경험카드 내용을 확인했습니다.</span></label><h2>공개 범위</h2>' +
      (heldByAdmin(record) ? '<p class="review-note">관리자가 공개를 중단했던 기록이에요. 내용을 고친 뒤 다시 요청해 주세요. 동아리 공개도 관리자 검토를 거쳐요.' + (shownReason(record.reviewComment) ? "<br>중단 사유: " + esc(record.reviewComment) : "") + "</p>" : "") +
      '<div class="choice-list">' +
      '<label><input type="radio" name="visibility" value="private"' + (visibility === "private" ? " checked" : "") + "><span>나만 보기</span></label>" +
      '<label><input type="radio" name="visibility" value="club"' + (visibility === "club" ? " checked" : "") + (clubAllowed ? "" : " disabled") +
      "><span>해당 동아리원에게만 공개" + (clubAllowed ? ' <span class="club-only">(' + esc(clubShortLabel(record.groupId) || recordGroupLabel(record)) + "만)</span>" : " <small class=\"muted\">소속 동아리가 없습니다</small>") + "</span></label>" +
      '<label><input type="radio" name="visibility" value="department"' + (visibility === "department" ? " checked" : "") + "><span>행정학과 전체</span></label></div>" +
      '<p class="field-hint scope-tip">학과 전체 공개를 고르면 동아리에 속하지 않은 학우도 볼 수 있어요. 익명으로도 공유할 수 있어요.</p>' +
      '<p class="field-hint" id="passport-scope-note">' + esc(passportScopeNote(record, visibility)) + "</p>" +
      '<div id="passport-consents"' + (visibility === "private" ? " hidden" : "") + ">" +
      '<fieldset class="member-choice name-choice"><legend>작성자 표시</legend>' +
      '<label><input type="radio" name="nameMode" value="nick"' + (anonOn ? "" : " checked") + "> 닉네임 표시</label>" +
      '<label><input type="radio" name="nameMode" value="anon"' + (anonOn ? " checked" : "") + "> 익명</label></fieldset>" +
      '<p class="field-hint scope-tip" id="passport-anon-note"' + (anonOn ? "" : " hidden") + '>익명으로 공개하면 첨부파일은 공유되지 않아요. 파일도 함께 나누고 싶다면 닉네임 공개를 선택해 주세요.</p>' +
      '<label class="check"><input type="checkbox" name="shareConsent"' + (shareOn ? " checked" : "") + "><span>선택한 범위에 자료를 공유하는 것에 동의합니다.</span></label>" +
      '<label class="check"><input type="checkbox" name="rightsConfirmed"' + (rightsOn ? " checked" : "") + "><span>개인정보 및 저작권 문제를 확인했습니다.</span></label>" +
      (hasFiles ? '<label class="check" id="passport-file-share"' + (anonOn ? " hidden" : "") + '><input type="checkbox" name="fileShareConsent"' + (fileShareOn ? " checked" : "") + '><span>첨부파일도 함께 공유합니다. <small class="muted">(선택) 동의하면 열람할 수 있는 학생이 로그인 후 내려받을 수 있어요.</small></span></label>' : "") +
      "</div>" +
      "</aside></div>" +
      '<p id="passport-status" role="status">'+(!traceComplete(record)?'P-TRACE에서 필수항목을 작성해 주세요.':'')+'</p>' +
      '<div class="trace-actions"><a class="btn btn-line" id="passport-back" href="#/trace?id=' + esc(record.recordId) + '">← 이전 단계</a>' +
      '<div class="trace-actions-right"><button type="button" class="btn btn-line" id="passport-save">임시저장</button>' +
      '<button type="button" class="btn btn-blue" id="passport-final"' + (ready ? "" : " disabled") + ">" + finalLabel + "</button></div></div></form></div>";
  }

  function byUpdated(a, b) {
    return String(b.updatedAt).localeCompare(String(a.updatedAt));
  }

  function canApprove(record) {
    return isClubActivityRecord(record) &&
      record.authorVerified === true &&
      record.shareConsent === true &&
      record.rightsConfirmed === true &&
      (record.visibility === "department" || (record.visibility === "club" && record.needsReview === true)) &&
      record.status === "pending";
  }

  function reviewQueue() {
    return state.records.filter(canApprove).sort(byUpdated);
  }

  function returnedReviewRecords() {
    return state.records.filter(function (record) {
      return isClubActivityRecord(record) &&
        record.status === "returned" &&
        record.reviewAction !== "unpublish" &&
        (record.visibility === "department" || record.needsReview === true) &&
        record.shareConsent === true &&
        record.authorVerified === true;
    }).sort(byUpdated);
  }

  function unpublishedRecords() {
    return state.records.filter(function (record) {
      return isClubActivityRecord(record) && record.reviewAction === "unpublish";
    }).sort(byUpdated);
  }

  function clubSharedRecords() {
    return state.records.filter(isClubShared).sort(byUpdated);
  }

  function reviewBucket(tab) {
    if (tab === "approved") return sharedRecords();
    if (tab === "returned") return returnedReviewRecords();
    if (tab === "unpublished") return unpublishedRecords();
    return reviewQueue();
  }

  function reviewTab(params) {
    var tab = params && params.get("tab") || "pending";
    if (["pending", "approved", "returned", "unpublished"].indexOf(tab) === -1) tab = "pending";
    return tab;
  }

  function matchesReview(record, query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return true;
    return (String(record.title || "") + " " + String(record.category || "")).toLowerCase().indexOf(q) !== -1;
  }

  function reviewStatusLabel(record) {
    if (record.reviewAction === "unpublish") return "공개 중단";
    if (record.status === "returned") return "수정 요청";
    if (record.status === "approved" && record.visibility === "department") return "승인 완료";
    if (isClubShared(record)) return "동아리 공개";
    if (record.status === "pending") return record.needsReview === true ? "검토 대기 (공개 중단 이력)" : "검토 대기";
    return STATUS_LABEL[record.status] || record.status || "미기록";
  }

  function reviewStamp(record) {
    return [
      record.updatedAt, record.authorVerified, record.shareConsent, record.rightsConfirmed,
      record.visibility, record.status, record.reviewAction, record.title, record.situation,
      record.difficulty, record.action, record.lesson, record.source, record.groupName,
      JSON.stringify(record.problems || []), record.summary, record.myRole, record.period, record.output, record.nextTime, record.resources, record.anonymous,
      record.year, record.category
    ].join("\u001f");
  }

  function readStoredRecord(id) {
    if (cloud.on) return cloud.snap[id] ? JSON.parse(cloud.snap[id]) : null;
    var got = safeGet(KEYS.records);
    if (!got.ok || got.value == null) return null;
    try {
      var list = JSON.parse(got.value);
      if (!Array.isArray(list)) return null;
      return list.filter(function (item) { return item && item.recordId === id; })[0] || null;
    } catch (err) {
      return null;
    }
  }

  function nextLogId() {
    var max = 0;
    state.logs.forEach(function (item) {
      var match = /^L(\d+)$/.exec(item.logId || "");
      if (match) max = Math.max(max, parseInt(match[1], 10));
    });
    return "L" + String(max + 1).padStart(2, "0");
  }

  function adminCanOpen(record) {
    if (!record) return false;
    if (canApprove(record)) return true;
    if (canUnpublish(record)) return true;
    if (record.reviewAction === "unpublish") return true;
    return record.status === "returned" &&
      record.reviewAction !== "unpublish" &&
      (record.visibility === "department" || record.needsReview === true) &&
      record.shareConsent === true &&
      record.authorVerified === true;
  }

  function reviewRowsMarkup(tab, query) {
    var items = reviewBucket(tab).filter(function (record) { return matchesReview(record, query); });
    if (!items.length) {
      var empty = query
        ? "검색 결과가 없습니다."
        : (tab === "approved"
          ? "승인된 경험카드가 없습니다."
          : tab === "returned"
            ? "수정 요청한 자료가 없습니다."
            : tab === "unpublished"
              ? "공개를 중단한 자료가 없습니다."
              : "검토 대기 중인 자료가 없습니다.");
      return '<tr><td colspan="7">' + empty + "</td></tr>";
    }
    return items.map(function (record) {
      var when = tab === "pending" ? record.updatedAt : (record.reviewedAt || record.updatedAt);
      return "<tr><td>" + esc(record.recordId) + "</td><td>" + esc(fieldText(record.title)) + "</td><td>" +
        esc(authorLabel(record)) + "</td><td>" + esc(fieldText(record.category)) + "</td><td>" +
        esc(formatDate(when)) + "</td><td>" + esc(reviewStatusLabel(record)) + "</td><td>" +
        '<a class="btn btn-line" href="#/studio/review?id=' + esc(record.recordId) + '">검토하기</a></td></tr>';
    }).join("");
  }

  function reviewTableHtml(tab, query) {
    return '<div class="table-wrap"><table class="data-table" id="review-table" data-tab="' + esc(tab) + '"><thead><tr>' +
      "<th>자료 번호</th><th>활동명</th><th>작성자</th><th>활동 유형</th><th>공개 요청일</th><th>검토 상태</th><th></th>" +
      "</tr></thead><tbody id=\"review-rows\">" + reviewRowsMarkup(tab, query) + "</tbody></table></div>";
  }

  var studioTile = "";   // 고른 타일. 비어 있으면 검토 대기 유무로 정한다.
  var studioClub = "";   // 동아리 공개 목록의 동아리 선택
  var boardDoneOpen = false;  // Q&A 답변: '답변 완료' 묶음 펼침 (기본 접힘)
  var boardFocus = "";        // 운영기록에서 누른 질문
  var boardEditing = {};      // 수정 중인 답변 id
  var boardDrafts = {};       // 아직 저장하지 않은 답변 글 (화면이 다시 그려져도 남긴다)
  var boardJustSaved = [];    // 방금 저장한 순서 (답변 완료 맨 위로)

  // 학생이 고치는 중인 기록: 수정 요청 + 공개 중단
  function studioReturnedRecords() {
    return returnedReviewRecords().concat(unpublishedRecords().filter(function (record) {
      return record.status === "returned";
    })).sort(byUpdated);
  }

  // 사유 없이 반려하던 때의 자동 문구는 사유로 보여 주지 않는다.
  function shownReason(text) {
    text = String(text || "").trim();
    return text === "알림에서 반려했습니다." ? "" : text;
  }
  var REASON_PRESETS = [
    "개인정보(이름·연락처 등)가 들어 있어요.",
    "욕설·비하 등 부적절한 표현이 있어요.",
    "성적이거나 불쾌감을 줄 수 있는 내용이 있어요.",
    "특정 개인이나 단체를 비난하는 내용이 있어요.",
    "첨부파일의 공개 가능 여부(저작권 등)를 확인해 주세요."
  ];
  // 사유 입력 창. 사유가 있어야만 done(사유)을 부른다.
  function askReason(title, okLabel, done) {
    var old = document.getElementById("reason-dialog");
    if (old) old.remove();
    var box = document.createElement("dialog");
    box.id = "reason-dialog";
    box.className = "reason-dialog";
    box.innerHTML = '<form novalidate><h2>' + esc(title) + '</h2><p class="muted">사유는 작성자에게도 보여요.</p>' +
      '<div class="reason-pills" role="group" aria-label="자주 쓰는 사유">' + REASON_PRESETS.map(function (text) {
        return '<button type="button" class="reason-pill" aria-pressed="false">' + esc(text) + "</button>";
      }).join("") + "</div>" +
      '<label class="stack">사유<textarea name="reason" maxlength="1000" placeholder="직접 적어도 돼요."></textarea></label>' +
      '<p class="form-alert" role="alert" hidden></p>' +
      '<div class="reason-actions"><button type="button" class="btn btn-line" data-reason-cancel>취소</button><button type="submit" class="btn btn-blue">' + esc(okLabel) + "</button></div></form>";
    var form = box.querySelector("form");
    var area = form.elements.reason;
    var alertLine = box.querySelector(".form-alert");
    var pills = Array.prototype.slice.call(box.querySelectorAll(".reason-pill"));
    function sync() {
      pills.forEach(function (pill) { pill.setAttribute("aria-pressed", area.value.indexOf(pill.textContent) === -1 ? "false" : "true"); });
      if (area.value.trim()) alertLine.hidden = true;
    }
    function close() {
      window.removeEventListener("hashchange", close);
      if (box.open) box.close();
      box.remove();
    }
    pills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        var text = pill.textContent;
        if (area.value.indexOf(text) === -1) area.value = (area.value.trim() ? area.value.trim() + " " : "") + text;
        else area.value = area.value.split(text).join("").replace(/ {2,}/g, " ").trim();
        sync();
      });
    });
    area.addEventListener("input", sync);
    box.querySelector("[data-reason-cancel]").addEventListener("click", close);
    box.addEventListener("cancel", function (event) { event.preventDefault(); close(); });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      event.stopPropagation();
      var reason = area.value.trim().slice(0, 1000);
      if (!reason) {
        alertLine.textContent = "사유를 선택하거나 적어 주세요.";
        alertLine.hidden = false;
        return;
      }
      close();
      done(reason);
    });
    window.addEventListener("hashchange", close);
    document.body.appendChild(box);
    box.showModal();
  }

  function studioDayNo(iso) {
    var then = new Date(iso);
    if (isNaN(then.getTime())) return "";
    var now = new Date();
    var days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(then.getFullYear(), then.getMonth(), then.getDate())) / 86400000);
    return Math.max(1, days + 1) + "일째";
  }

  function studioRowHtml(kind, record) {
    var meta = [recordGroupLabel(record) || "동아리", authorLabel(record), record.year || ""];
    var title = esc(record.title || "제목 없음");
    var id = esc(record.recordId);
    var main = "";
    var side = "";
    if (kind === "pending") {
      main = '<details><summary><strong>' + title + "</strong><small>" + esc(meta.concat(shareScopeLabel(record), "내용 보기").filter(Boolean).join(" · ")) + "</small></summary>" +
        storyHtml(record, "h4") + "</details>" +
        (record.needsReview === true ? '<p class="review-note">공개 중단 후 다시 요청한 기록이에요.' + (shownReason(record.reviewComment) ? " 이전 사유: " + esc(record.reviewComment) : "") + "</p>" : "");
      side = '<button type="button" class="btn btn-blue" data-notice-action="approve" data-id="' + id + '">승인</button>' +
        '<button type="button" class="btn btn-line" data-notice-action="return" data-id="' + id + '">반려</button>';
    } else if (kind === "returned") {
      if (record.reviewAction === "unpublish") meta.push("공개 중단");
      var reason = shownReason(record.reviewReason || record.reviewComment);
      main = "<strong>" + title + "</strong><small>" + esc(meta.filter(Boolean).join(" · ")) + "</small>" +
        (reason ? '<p class="studio-reason">돌려보낸 이유: ' + esc(reason) + "</p>" : "");
      side = '<span class="studio-days">' + esc(studioDayNo(record.reviewedAt || record.updatedAt)) + "</span>";
    } else {
      meta.push(formatDate(record.reviewedAt || record.updatedAt));
      main = '<a href="#/card/' + id + '"><strong>' + title + "</strong></a><small>" + esc(meta.filter(Boolean).join(" · ")) + "</small>";
      side = '<button type="button" class="btn btn-line unpublish-btn" data-unpublish="' + id + '">공개 중단</button>';
    }
    return '<li><div class="studio-row-main">' + main + '</div><div class="studio-row-side">' + side + "</div></li>";
  }

  function dashboardHtml() {
    var lists = {
      pending: reviewQueue(),
      returned: studioReturnedRecords(),
      department: publicRecords(),
      club: clubSharedRecords()
    };
    var current = studioTile || (lists.pending.length ? "pending" : "department");
    var tiles = [
      ["pending", "공개 검토 대기", "승인할 카드 없음"],
      ["returned", "수정 요청 자료", "돌려보낸 카드 없음"],
      ["department", "학과 공개", ""],
      ["club", "동아리 공개", ""]
    ].map(function (tile) {
      var n = lists[tile[0]].length;
      var alert = !!tile[2] && n > 0;
      return '<button type="button" class="studio-tile' + (alert ? " is-alert" : "") + '" data-studio-tile="' + tile[0] + '" aria-pressed="' + (current === tile[0]) + '">' +
        '<span class="studio-tile-label">' + (alert ? '<i class="studio-dot" aria-hidden="true"></i>' : "") + tile[1] + "</span><strong>" + n + "</strong>" +
        '<span class="studio-tile-sub">' + (tile[2] ? (n ? "확인하기 →" : tile[2]) : "공개 중") + "</span></button>";
    }).join("");
    var info = {
      pending: ["공개 검토 대기", "지금 승인할 경험카드가 없어요."],
      returned: ["수정 요청 자료 · 학생이 고치는 중", "돌려보낸 카드가 없어요."],
      department: ["공개 중인 경험카드 · 학과 공개", "학과에 공개 중인 경험카드가 없어요."],
      club: ["공개 중인 경험카드 · 동아리 공개", "동아리에 공개 중인 경험카드가 없어요."]
    }[current];
    var rows = lists[current];
    var clubSelect = "";
    if (current === "club") {
      if (studioClub) rows = rows.filter(function (record) { return record.groupId === studioClub; });
      clubSelect = '<select id="studio-club" aria-label="동아리"><option value="">동아리 전체</option>' + DEPT_CLUBS.map(function (c) {
        return '<option value="' + esc(c.clubId) + '"' + (studioClub === c.clubId ? " selected" : "") + ">" + esc(c.label) + "</option>";
      }).join("") + "</select>";
    }
    var list = rows.length
      ? '<ul class="studio-list">' + rows.map(function (record) { return studioRowHtml(current, record); }).join("") + "</ul>"
      : '<p class="studio-list studio-list-empty">' + info[1] + "</p>";
    return '<div class="studio-hello studio-hello-row"><div><div class="studio-title"><h1 class="script" lang="en">Good to see you.</h1>' +
      '<img src="assets/pip-handoff.png" alt="서류를 전달하는 PIP"></div>' +
      "<p>오늘 먼저 처리할 검토를 확인해 보세요.</p></div></div>" +
      '<div class="studio-tiles">' + tiles + "</div>" +
      '<section class="studio-section"><div class="studio-list-head"><h2>' + info[0] + "</h2>" + clubSelect + "</div>" + list + "</section>";
  }

  function reviewListHtml(params) {
    var tab = reviewTab(params);
    var labels = [
      ["pending", "검토 대기"],
      ["approved", "승인 완료"],
      ["returned", "수정 요청"],
      ["unpublished", "공개 중단"]
    ];
    var tabs = labels.map(function (item) {
      var current = item[0] === tab ? ' aria-current="page"' : "";
      return '<a href="#/studio/review?tab=' + item[0] + '"' + current + ">" + item[1] + " " +
        reviewBucket(item[0]).length + "</a>";
    }).join("");
    return "<header class=\"studio-block\"><h1>경험카드 검토</h1>" +
      "<p>학과 전체 공개를 요청한 자료만 다룹니다. 나만 보기 기록과 동아리 내부 공유는 이 목록에 넣지 않습니다.</p></header>" +
      '<nav class="studio-tabs" aria-label="검토 상태">' + tabs + "</nav>" +
      '<label class="studio-search">활동명 또는 활동 유형<input id="review-q" type="search" autocomplete="off"></label>' +
      reviewTableHtml(tab, "");
  }

  function reviewDetailHtml(id) {
    var record = findRecord(id);
    if (!record || !adminCanOpen(record)) {
      return '<a class="back-link" href="#/studio/review">← 검토 목록</a><article class="review-card"><h1>검토 대상이 아닙니다.</h1>' +
        "<p>나만 보기 기록은 검토 화면에서 열지 않습니다. 원본 파일과 비공개 링크도 보여 주지 않습니다.</p></article>";
    }
    var facts = [
      ["자료 번호", record.recordId],
      ["활동명", record.title],
      ["작성자 닉네임", authorLabel(record)],
      ["활동 단체", recordGroupLabel(record) || "소속 미기록"],
      ["활동연도", record.year],
      ["활동 유형", categoryLabel(record)],
      ["검색 태그", (record.tags || []).join(", ")],
      ["공개 가능한 자료 출처", record.source],
      ["작성일", formatDate(record.createdAt)],
      ["최종 수정일", formatDate(record.updatedAt)]
    ].map(function (item) {
      return '<div class="review-fact"><h2>' + item[0] + "</h2><p>" + esc(fieldText(item[1])) + "</p></div>";
    }).join("") + storyHtml(record, "h2");
    var student = "<h2>작성자 확인 상태</h2><ul class=\"plain-list\">" +
      "<li>작성자 확인: " + (record.authorVerified === true ? "완료" : "미완료") + "</li>" +
      "<li>공개 동의: " + (record.shareConsent === true ? "유지" : "없음") + "</li>" +
      "<li>개인정보·저작권 확인: " + (record.rightsConfirmed === true ? "완료" : "미완료") + "</li>" +
      "<li>첨부파일 공유: " + (record.fileShareConsent === true ? "동의" : "동의하지 않음") + "</li>" +
      "<li>공개 범위: " + esc(VIS_LABEL[record.visibility] || record.visibility || "미기록") + "</li>" +
      "<li>검토 상태: " + esc(reviewStatusLabel(record)) + "</li></ul>" +
      "<p>작성자의 동의와 기록 내용은 관리자가 대신 바꾸지 않습니다.</p>";
    var previous = record.reviewComment
      ? '<p class="review-note">이전 검토 의견: ' + esc(record.reviewComment) + "</p>"
      : "";
    var form = "";
    if (canApprove(record) || canUnpublish(record)) {
      var checks = canApprove(record)
        ? '<fieldset><legend>검토 항목</legend>' +
          '<label class="check"><input type="checkbox" name="consent"><span>작성자의 공개 동의를 확인했습니다.</span></label>' +
          '<label class="check"><input type="checkbox" name="rights"><span>개인정보 및 저작권 관련 내용을 검토했습니다.</span></label>' +
          '<label class="check"><input type="checkbox" name="source"><span>공개되는 내용과 자료 출처를 확인했습니다.</span></label>' +
          '<label class="check"><input type="checkbox" name="fit"><span>' + (record.visibility === "club" ? "동아리원" : "학과 구성원") + '이 활용하기에 적절한 내용인지 검토했습니다.</span></label></fieldset>'
        : "";
      var buttons = canApprove(record)
        ? '<button type="button" class="btn btn-blue" id="review-approve" data-admin-action="approve" data-id="' + esc(record.recordId) + '" disabled>공개 승인하기</button>' +
          '<button type="button" class="btn btn-line" data-admin-action="return" data-id="' + esc(record.recordId) + '">수정 요청하기</button>'
        : '<button type="button" class="btn btn-line" data-admin-action="unpublish" data-id="' + esc(record.recordId) + '">공개 중단하기</button>';
      var reasonHint = canApprove(record)
        ? "수정 요청에는 사유가 필요합니다. 승인 의견은 비워 둘 수 있습니다."
        : "공개 중단 사유를 입력해 주세요.";
      form = '<form id="review-form" data-id="' + esc(record.recordId) + '" data-stamp="' + esc(reviewStamp(record)) + '">' +
        student + checks +
        '<label class="stack">검토 의견<textarea name="comment" maxlength="1000"></textarea></label>' +
        "<p>" + reasonHint + "</p>" + previous +
        '<div class="trace-actions-right">' + buttons + "</div>" +
        '<p id="review-status" role="status"></p></form>';
    } else {
      form = student + previous + "<p>작성자가 내용을 고치고 다시 공개를 요청하면 검토 대기로 돌아옵니다.</p>";
    }
    return '<a class="back-link" href="#/studio/review">← 검토 목록</a><div class="review-layout">' +
      '<article class="review-card">' + facts + "</article>" +
      '<aside class="review-panel">' + form + "</aside></div>";
  }

  var logFilter = "", logPeriod = "month", logShown = 20;
  var LOG_TYPES = [["approve", "공개 승인"], ["return", "수정 요청"], ["unpublish", "공개 중단"], ["qa", "Q&A 답변"]];
  var LOG_PERIODS = [["week", "이번 주"], ["month", "이번 달"], ["term", "이번 학기"], ["all", "전체"]];
  var LOG_STATUS = { draft: "작성 중", pending: "검토 중", approved: "공개", returned: "수정 요청", private: "비공개", published: "게시 중", withdrawn: "게시 중단", verified: "검토 완료", none: "미검토", closed: "운영 종료", active: "운영 중", rejected: "거절", archived: "보관", email_pending: "메일 인증 전", dept_pending: "학과 승인 대기", suspended: "이용 정지", student: "학생", admin: "관리자", professor: "교수", supervisor: "지도교수" };

  // 네 가지 처리가 아니면 "" (그 밖). 예전 기록에도 '수정 요청'이 있어 대상 종류를 함께 본다.
  function logKind(item) {
    if (item.targetType === "qa") return "qa";
    if (item.targetType && item.targetType !== "record") return "";
    var hit = LOG_TYPES.filter(function (type) { return type[0] !== "qa" && type[1] === item.action; })[0];
    return hit ? hit[0] : "";
  }
  // 이번 주는 월요일부터, 학기는 3월 1일·9월 1일부터.
  function logStart(period) {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    if (period === "week") return new Date(y, m, now.getDate() - ((now.getDay() + 6) % 7));
    if (period === "month") return new Date(y, m, 1);
    if (period === "term") return m >= 8 ? new Date(y, 8, 1) : m >= 2 ? new Date(y, 2, 1) : new Date(y - 1, 8, 1);
    return null;
  }
  function logDayLabel(date) {
    var now = new Date();
    return (date.getFullYear() !== now.getFullYear() ? date.getFullYear() + "년 " : "") + (date.getMonth() + 1) + "월 " + date.getDate() + "일" +
      (date.toDateString() === now.toDateString() ? " (오늘)" : "");
  }
  function logTime(date) {
    return ("0" + date.getHours()).slice(-2) + ":" + ("0" + date.getMinutes()).slice(-2);
  }
  function logNickname(id) {
    var row = (cloud.directory || []).filter(function (item) { return item.id === id; })[0];
    if (row && row.nickname) return row.nickname;
    var me = currentUser();
    return id === me.authorId && me.displayName ? me.displayName : "";
  }
  // 대상이 서버에 남아 있는지: true 지워짐 / false 있지만 지금 계정은 볼 수 없음 / null 모름
  function logGone(kind, id) {
    if (!cloud.on) return true;
    var hit = cloud.logTargets && cloud.logTargets[kind + ":" + id];
    return hit ? !hit.found : null;
  }
  // 관리자·지도교수가 운영기록에서 검토 중·수정 요청 카드를 열어 볼 수 있는지
  function staffPeek(record) {
    return isStaff() && isClubActivityRecord(record) && record.held !== true && record.visibility !== "private" &&
      (record.status === "pending" || record.status === "returned");
  }
  function logTargetHtml(item, kind) {
    var id = item.recordId || item.targetId || "";
    var deleted = "<span>(삭제된 기록)</span>";
    if (kind === "qa") {
      var post = boardPosts().filter(function (p) { return p.id === id; })[0];
      if (post) {
        var body = String(post.body || "").replace(/\s+/g, " ");
        return '<a href="#/studio/board" data-log-qa="' + esc(id) + '">' + esc(body.length > 34 ? body.slice(0, 34) + "…" : body) + "</a>";
      }
      var qaGone = isAdmin() && state.boardMode === "ok" ? true : logGone("qa", id);
      return qaGone === true ? deleted : "<span>" + (qaGone === false ? "(비공개 질문)" : "(질문을 불러올 수 없어요)") + "</span>";
    }
    if (item.targetType && item.targetType !== "record") {
      var names = { member: "회원", club: "동아리", question: "질문", answer: "답변", knowledge: "지식자료", faq: "이용 안내" };
      var name = item.targetType === "club" ? clubShortLabel(id) : item.targetType === "member" ? logNickname(id) : "";
      return "<span>" + esc([names[item.targetType] || item.targetType, name || id].filter(Boolean).join(" · ")) + "</span>";
    }
    var record = findRecord(id);
    if (record) {
      var label = esc([record.title || "제목 없음", recordGroupLabel(record)].filter(Boolean).join(" · "));
      return canView(record, currentUser()) || staffPeek(record) ? '<a href="#/card/' + esc(id) + '">' + label + "</a>" : "<span>" + label + "</span>";
    }
    var gone = logGone("record", id);
    if (gone === true) return deleted;
    var hit = cloud.logTargets && cloud.logTargets["record:" + id];
    var title = item.title || (gone === false ? "(지금은 볼 수 없는 카드)" : "(제목을 불러올 수 없어요)");
    return "<span>" + esc([title, clubShortLabel(item.groupId || (hit && hit.club_id))].filter(Boolean).join(" · ")) + "</span>";
  }
  function logRowHtml(item) {
    var kind = logKind(item);
    var change = [item.beforeStatus, item.afterStatus].filter(Boolean).map(function (value) {
      return String(value).split("/").map(function (word) { return LOG_STATUS[word] || word; }).join("·");
    }).join(" → ");
    var reason = shownReason(item.reason);
    return '<li class="log-row"><span class="log-time">' + logTime(new Date(item.createdAt)) + "</span>" +
      '<span class="log-kind' + (kind ? " k-" + kind : "") + '">' + esc(item.action || "처리") + "</span>" +
      '<span class="log-target">' + logTargetHtml(item, kind) + (change ? '<small class="log-change">' + esc(change) + "</small>" : "") + "</span>" +
      '<span class="log-who">' + esc(logNickname(item.adminId) || "관리자") + "</span>" +
      (reason ? '<p class="log-reason">사유: ' + esc(reason) + "</p>" : "") + "</li>";
  }

  function logsHtml() {
    var start = logStart(logPeriod);
    var items = state.logs.filter(function (item) { return !start || new Date(item.createdAt) >= start; }).sort(function (a, b) {
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    var stats = LOG_TYPES.map(function (type) {
      var n = items.filter(function (item) { return logKind(item) === type[0]; }).length;
      return '<div class="log-stat">' + esc(type[1]) + "<strong>" + n + "</strong></div>";
    }).join("");
    var pills = [["", "전체"]].concat(LOG_TYPES).map(function (type) {
      return '<button type="button" class="log-pill" data-log-filter="' + type[0] + '" aria-pressed="' + (logFilter === type[0]) + '">' + esc(type[1]) + "</button>";
    }).join("");
    var options = LOG_PERIODS.map(function (period) {
      return '<option value="' + period[0] + '"' + (logPeriod === period[0] ? " selected" : "") + ">" + period[1] + "</option>";
    }).join("");
    var rows = logFilter ? items.filter(function (item) { return logKind(item) === logFilter; }) : items;
    var days = [];
    rows.slice(0, logShown).forEach(function (item) {
      var label = logDayLabel(new Date(item.createdAt));
      if (!days.length || days[days.length - 1].label !== label) days.push({ label: label, rows: [] });
      days[days.length - 1].rows.push(logRowHtml(item));
    });
    var list = days.length
      ? '<div class="log-table">' + days.map(function (day) {
        return '<h2 class="log-day">' + esc(day.label) + '</h2><ul class="log-rows">' + day.rows.join("") + "</ul>";
      }).join("") + "</div>"
      : '<p class="empty">' + (state.logs.length ? "이 기간에 해당하는 기록이 없어요." : "저장된 운영기록이 없습니다.") + "</p>";
    return "<header class=\"studio-block\"><h1>운영기록</h1><p>경험카드 승인, 자료, 회원과 동아리 처리 이력이 이 목록에 남습니다.</p></header>" +
      '<div class="log-stats">' + stats + "</div>" +
      '<div class="log-bar"><div class="log-pills">' + pills + '</div><select id="log-period" class="log-period" aria-label="기간">' + options + "</select></div>" +
      list + (rows.length > logShown ? '<button type="button" class="btn btn-line log-more" data-log-more>더 보기</button>' : "");
  }
  // 지운 대상과 '볼 수 없는' 대상을 구분하려고, 운영기록 화면을 열 때 서버에 확인한다.
  function loadLogTargets() {
    return cloud.client.rpc("admin_log_targets").then(function (res) {
      if (res.error) return null;
      var map = {};
      (res.data || []).forEach(function (row) { map[row.kind + ":" + row.target_id] = row; });
      return map;
    }, function () { return null; });
  }
  function refreshLogTargets() {
    if (!cloud.on || !cloud.user) return;
    cloud.queue.then(loadLogTargets).then(function (map) {
      if (!map || JSON.stringify(map) === JSON.stringify(cloud.logTargets)) return;
      cloud.logTargets = map;
      var route = parseRoute();
      if (route.view === "studio" && route.section === "logs") renderStudio();
    });
  }

  function laterHtml(section) {
    var pages = {
      knowledge: ["지식자료 관리", "학과 공식 안내자료, 동아리 운영 노하우, 인수인계 자료, 검토된 Q&A 답변, 학과 행정절차를 다룰 예정입니다. 인수인계서 양식은 아직 정하지 않았습니다. 이 메뉴는 후속 개발 예정입니다."],
      qa: ["Q&A 관리", "학생 질문과 답변을 검토하고, 유용한 답변을 지식자료로 바꾸는 기능은 후속 개발 예정입니다."],
      faq: ["FAQ 관리", "학생용 FAQ를 등록하고 수정하는 기능은 후속 개발 예정입니다."],
      refresh: ["정보 갱신", "오래되었거나 수정이 필요한 정보를 관리하는 기능은 후속 개발 예정입니다."],
      handover: ["관리자 인수인계", "운영 매뉴얼과 미처리 업무, 주요 운영기록을 넘기는 기능은 후속 개발 예정입니다. 지금까지의 처리 이력은 운영기록에 저장됩니다."],
      settings: ["설정", "관리자 설정은 후속 개발 예정입니다. 지금 계정은 교육용 가상 관리자이며, 실제 장학생 선발이나 정식 운영제도가 아닙니다."]
    };
    var item = pages[section];
    if (!item) return '<article class="review-card"><h1>메뉴를 찾지 못했습니다.</h1></article>';
    var extra = section === "handover" ? '<p><a class="btn btn-line" href="#/studio/logs">운영기록 보기</a></p>' : "";
    return '<article class="review-card"><h1>' + item[0] + "</h1><p>" + item[1] + "</p>" + extra + "</article>";
  }

  function commitAdmin(recordId, action) {
    function fail(message) { return { ok: false, message: message }; }
    if (!isAdmin()) return fail("관리자만 처리할 수 있습니다.");
    if (state.recordsMode !== "ok" || state.logsMode !== "ok") return fail("저장소를 사용할 수 없어 처리하지 않았습니다.");
    var record = findRecord(recordId);
    if (!record) return fail("기록을 찾지 못했습니다.");
    var form = document.getElementById("review-form");
    if (!form || form.getAttribute("data-id") !== recordId) return fail("검토 화면을 다시 열어 주세요.");
    var comment = form.elements.comment ? form.elements.comment.value.trim() : "";
    var stored = readStoredRecord(recordId);
    var seen = form.getAttribute("data-stamp");
    if (!stored || reviewStamp(stored) !== seen || reviewStamp(record) !== seen) {
      return fail("기록이 바뀌어 이 화면에서는 처리할 수 없습니다. 검토 목록을 다시 열어 주세요.");
    }
    if (action === "approve") {
      if (!canApprove(stored)) return fail("공개 동의나 검토 요청 상태가 바뀌어 승인할 수 없습니다.");
      var names = ["consent", "rights", "source", "fit"];
      if (names.some(function (name) { return !form.elements[name] || !form.elements[name].checked; })) {
        return fail("검토 항목을 모두 확인해 주세요.");
      }
    } else if (action === "return") {
      if (!canApprove(stored)) return fail("검토 대기 자료만 수정 요청할 수 있습니다.");
      if (!comment) return fail("사유를 입력해 주세요.");
    } else if (action === "unpublish") {
      if (!canUnpublish(stored)) return fail("공개 중인 자료만 공개를 중단할 수 있습니다.");
      if (!comment) return fail("사유를 입력해 주세요.");
    } else {
      return fail("처리할 수 없는 요청입니다.");
    }
    var labels = { approve: "공개 승인", return: "수정 요청", unpublish: "공개 중단" };
    var snap = cloneRecord(record);
    var before = record.status;
    var now = new Date().toISOString();
    record.reviewedBy = currentUser().authorId;
    record.reviewedAt = now;
    record.reviewComment = comment;
    // 작성자의 첨부파일 공유 동의는 승인 시 유지하고, 수정 요청·공개 중단 때만 거둔다.
    if (action !== "approve") record.fileShareConsent = false;
    record.updatedAt = now;
    if (action === "approve") {
      record.status = "approved";
      record.reviewAction = "approve";
      record.reviewReason = "";
      delete record.needsReview;
    } else if (action === "return") {
      record.status = "returned";
      record.reviewAction = "return";
      record.reviewReason = comment;
    } else {
      record.status = "returned";
      record.reviewAction = "unpublish";
      record.reviewReason = comment;
      record.needsReview = true;
      record.passportDraft = null;
    }
    if (!persistRecords()) {
      restoreRecord(record, snap);
      return fail("기록 저장에 실패해 처리하지 않았습니다.");
    }
    var log = {
      logId: nextLogId(),
      adminId: currentUser().authorId,
      recordId: record.recordId,
      action: labels[action],
      beforeStatus: before,
      afterStatus: record.status,
      reason: comment,
      createdAt: now
    };
    state.logs.push(log);
    if (!persistLogs()) {
      state.logs.pop();
      restoreRecord(record, snap);
      var rolled = persistRecords();
      return fail(rolled
        ? "운영기록 저장에 실패해 자료 상태도 되돌렸습니다."
        : "운영기록 저장에 실패했고 자료 상태도 되돌리지 못했습니다. 새로고침 후 기록을 확인해 주세요.");
    }
    var done = {
      approve: "공개 승인했습니다. 라이브러리에 반영했습니다.",
      return: "수정 요청을 저장했습니다.",
      unpublish: "공개를 중단했습니다. 라이브러리에서 제외했습니다."
    };
    return {
      ok: true,
      message: done[action],
      tab: action === "approve" ? "approved" : action === "unpublish" ? "unpublished" : "returned"
    };
  }

  function pendingMemberCount() {
    return state.members.filter(function (item) { return item && item.accountStatus === "dept_pending"; }).length;
  }

  function pendingClubCount() {
    return state.requests.filter(function (item) { return item && item.status === "pending" && item.kind === "register"; }).length;
  }

  function renderStudioAlert() {}

  function unpublishRecord(recordId, reason) {
    if (!isAdmin() || state.recordsMode !== "ok" || state.logsMode !== "ok") return;
    var record = findRecord(recordId);
    if (!record || !canUnpublish(record)) return;
    if (!reason) {
      askReason("‘" + (record.title || "제목 없음") + "’ 공개를 중단할까요?", "공개 중단", function (text) { unpublishRecord(recordId, text); });
      return;
    }
    var now = new Date().toISOString();
    var before = record.status;
    record.reviewedBy = currentUser().authorId;
    record.reviewedAt = now;
    record.reviewComment = reason;
    record.reviewReason = reason;
    record.reviewAction = "unpublish";
    record.status = "returned";
    record.fileShareConsent = false;
    record.needsReview = true;
    record.passportDraft = null;
    record.updatedAt = now;
    persistRecords();
    state.logs.push({
      logId: nextLogId(), adminId: currentUser().authorId, recordId: record.recordId,
      action: "공개 중단", beforeStatus: before, afterStatus: record.status, reason: reason, createdAt: now,
      title: record.title || "", groupId: record.groupId || ""
    });
    persistLogs();
    studioNotice = "공개를 중단했어요. 라이브러리에서 빠졌어요.";
    render();
  }

  function commitNoticeReview(recordId, action, reason) {
    if (!isAdmin() || state.recordsMode !== "ok" || state.logsMode !== "ok") return;
    var record = findRecord(recordId);
    if (!record || !canApprove(record)) return;
    if (action !== "approve" && action !== "return") return;
    if (action === "return" && !reason) {
      askReason("‘" + (record.title || "제목 없음") + "’ 카드를 반려할까요?", "반려", function (text) { commitNoticeReview(recordId, action, text); });
      return;
    }
    var now = new Date().toISOString();
    var before = record.status;
    var snap = cloneRecord(record);
    var comment = action === "return" ? reason : "";
    record.reviewedBy = currentUser().authorId;
    record.reviewedAt = now;
    record.reviewComment = comment;
    record.updatedAt = now;
    if (action === "approve") {
      record.status = "approved";
      record.reviewAction = "approve";
      record.reviewReason = "";
      delete record.needsReview;
    } else {
      record.fileShareConsent = false;
      record.status = "returned";
      record.reviewAction = "return";
      record.reviewReason = comment;
    }
    if (!persistRecords()) {
      restoreRecord(record, snap);
      return;
    }
    state.logs.push({
      logId: nextLogId(),
      adminId: currentUser().authorId,
      recordId: record.recordId,
      action: action === "approve" ? "공개 승인" : "수정 요청",
      beforeStatus: before,
      afterStatus: record.status,
      reason: comment,
      createdAt: now,
      title: record.title || "",
      groupId: record.groupId || ""
    });
    if (!persistLogs()) {
      state.logs.pop();
      restoreRecord(record, snap);
      persistRecords();
      return;
    }
    studioNotice = action === "approve" ? "경험카드를 승인했습니다." : "경험카드를 반려했습니다.";
    render();
  }

  // 지도교수: 처리 버튼과 입력칸을 모두 없애고 보기만 하게 만든다.
  function studioViewOnly(main) {
    function drop(node) { if (node && node.parentNode) node.parentNode.removeChild(node); }
    var all = function (sel) { return Array.prototype.slice.call(main.querySelectorAll(sel)); };
    all("form").forEach(function (form) {
      if (form.querySelector("[data-qa-admin]")) drop(form);
    });
    all("form[data-board-id]").forEach(function (form) {
      var box = form.elements.answer;
      var text = box ? String(box.value || "").trim() : "";
      var line = document.createElement("p");
      line.className = "studio-answer";
      line.textContent = text ? "답변: " + text : "아직 답변이 없어요.";
      form.parentNode.replaceChild(line, form);
    });
    all("[data-notice-action],[data-unpublish],[data-admin-action],[data-qa-admin],[data-member-action],[data-club-action],[data-club-close],[data-kn],[data-faq-action]").forEach(drop);
    all("#qa-stop-reason").forEach(function (box) { drop(box.closest("label")); });
    all("#knowledge-form, #faq-admin-form").forEach(function (form) {
      Array.prototype.forEach.call(form.querySelectorAll("button"), drop);
      Array.prototype.forEach.call(form.querySelectorAll("input, textarea, select"), function (field) { field.disabled = true; });
    });
    all("a.btn").forEach(function (link) {
      if (/\/studio\/(knowledge|faq)\/(new|edit)/.test(link.getAttribute("href") || "")) drop(link);
    });
    var tip = document.createElement("p");
    tip.className = "studio-viewonly";
    tip.textContent = "지도교수 계정은 보기만 할 수 있어요.";
    main.insertBefore(tip, main.firstChild);
  }

  function renderStudio() {
    var admin = isStaff();
    document.getElementById("studio-denied").hidden = admin;
    document.getElementById("studio-app").hidden = !admin;
    var main = document.getElementById("studio-main");
    if (!admin) {
      if (main) main.innerHTML = "";
      return;
    }
    var route = parseRoute();
    var section = route.section || "home";
    // 자료 관리(knowledge)는 메뉴에서 숨겼다. 서버 저장으로 바꾸면 이 줄과 index.html의 hidden을 풀면 된다.
    if (section === "review" || section === "qa" || section === "faq" || section === "knowledge") {
      location.hash = "#/studio";
      return;
    }
    document.querySelectorAll("#studio-side a").forEach(function (link) {
      if (link.getAttribute("data-studio") === section) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    var side = document.getElementById("studio-side");
    var sideBtn = document.getElementById("studio-nav-toggle");
    if (side) side.classList.remove("is-open");
    if (sideBtn) sideBtn.setAttribute("aria-expanded", "false");
    var note = "";
    if (studioNotice) {
      note = '<p class="studio-notice" role="status">' + esc(studioNotice) + "</p>";
      studioNotice = null;
    }
    var body = laterHtml(section);
    if (section === "home") body = dashboardHtml();
    else if (section === "board") body = boardAdminHtml();
    else if (section === "qa") body = route.params.get("id") ? qaAdminDetail(route.params.get("id")) : qaAdminList(route.params);
    else if (section === "knowledge") body = knowledgeStudioHtml(route);
    else if (section === "faq") body = faqStudioHtml(route);
    else if (section === "logs") body = logsHtml();
    else if (section === "members") body = membersAdminHtml(route.params);
    else if (section === "clubs") body = clubsAdminHtml(route.params);
    main.innerHTML = note + body;
    syncQaConditional(document.getElementById("knowledge-form"));
    syncKnowledgeForm();
    if (isSupervisor()) studioViewOnly(main);
    if (section === "clubs") refreshClubStats();
    if (section === "logs") refreshLogTargets();
    if (section === "board") refreshBoard();
    if (section === "board" && boardFocus) {
      var focusId = boardFocus;
      boardFocus = "";
      window.setTimeout(function () {
        var node = main.querySelector('[data-post-id="' + focusId + '"]');
        if (node) node.scrollIntoView({ block: "center" });
      }, 0);
    }
  }

  function showOnceForm() {
    var form = document.getElementById("once-form");
    if (form) form.hidden = false;
  }

  // ----- 1단계 첨부: 끌어다 놓기 -----
  var oncePicked = [];                       // 아직 저장하지 않은 파일
  var ONCE_MAX_FILES = 3;
  var ONCE_MAX_BYTES = 12 * 1024 * 1024;
  var ONCE_TYPES = /\.(pdf|ppt|pptx|doc|docx|hwpx|png|jpg|jpeg|gif|webp)$/i;

  function onceRecord() {
    var record = findRecord(parseRoute().params.get("id") || "");
    return record && record.authorId === currentUser().authorId ? record : null;
  }
  function onceKept(record) {
    return record && Array.isArray(record.attachments) ? record.attachments.filter(function (item) {
      return onceRemoved.indexOf(item.fileId) === -1;
    }) : [];
  }
  function onceDropError(lines) {
    var box = document.getElementById("once-drop-error");
    if (!box) return;
    box.hidden = !lines.length;
    box.innerHTML = lines.map(esc).join("<br>");
  }
  function addOnceFiles(list) {
    var record = onceRecord();
    var current = onceKept(record).concat(oncePicked);
    var total = current.reduce(function (sum, f) { return sum + (Number(f.size) || 0); }, 0);
    var count = current.length;
    var errors = [];
    Array.prototype.forEach.call(list || [], function (file) {
      var name = file.name || "파일";
      if (/\.hwp$/i.test(name)) errors.push(name + ": HWP는 올릴 수 없어요. HWPX나 PDF로 저장해 주세요.");
      else if (!ONCE_TYPES.test(name)) errors.push(name + ": 지원하지 않는 형식이에요.");
      else if (!file.size) errors.push(name + ": 빈 파일이거나 폴더예요.");
      else if (file.size > FILE_LIMIT) errors.push(name + ": 8MB를 넘어요.");
      else if (oncePicked.some(function (f) { return f.name === name && f.size === file.size; })) errors.push(name + ": 이미 골랐어요.");
      else if (count >= ONCE_MAX_FILES) errors.push(name + ": 파일은 최대 " + ONCE_MAX_FILES + "개까지예요.");
      else if (total + file.size > ONCE_MAX_BYTES) errors.push(name + ": 합계 12MB를 넘어요.");
      else { oncePicked.push(file); count += 1; total += file.size; }
    });
    renderOnceFiles(record);
    onceDropError(errors);
  }
  function renderOnceFiles(record) {
    var list = document.getElementById("once-file-list");
    var html = onceKept(record).map(function (item) {
      var status = item.stored ? "서버에 보관됨" : ("보관되지 않음" + (item.note ? " · " + item.note : ""));
      return '<li><span class="file-name">' + esc(item.name) + '</span><span class="muted">' + (item.size ? fileSizeText(item.size) + " · " : "") + esc(status) + "</span>" +
        (item.stored ? '<button type="button" class="text-btn" data-open-file="' + esc(item.fileId) + '">열기</button>' : "") +
        '<button type="button" class="file-x" data-drop-file="' + esc(item.fileId) + '" aria-label="' + esc(item.name) + ' 삭제">×</button></li>';
    }).join("");
    html += oncePicked.map(function (file, index) {
      return '<li><span class="file-name">' + esc(file.name) + '</span><span class="muted">' + fileSizeText(file.size) + " · 저장 전</span>" +
        '<button type="button" class="file-x" data-drop-new="' + index + '" aria-label="' + esc(file.name) + ' 삭제">×</button></li>';
    }).join("");
    list.innerHTML = html;
    syncOnceAI(record);
  }

  function materialAuthorLabel(record) { return String(record.materialAuthor || record.authorId || ""); }
  function categoryLabel(record) {
    var raw = String(record && record.category || "").trim();
    if (!raw) return "미기록";
    var norm = normCategory(raw);
    if (raw === "기타" && record.otherCategory) return "기타 · " + record.otherCategory;
    if (norm === "기타" && raw !== "기타") return "기타 · " + raw;
    return norm;
  }
  // V5: P∞INFINITE 양식 항목. 준비·마무리·결과 내용만 선택, 계기·목적과 진행은 필수.
  // 시행착오(어려웠던 점·이렇게 하세요·이건 피하세요)는 경험 정리의 어려움·배운 점과 겹쳐 양식에서 뺐다.
  var TEMPLATE_KEYS = [
    ["purpose", "계기·목적", true], ["prepare", "준비", false], ["progress", "진행", true],
    ["wrapup", "마무리", false], ["result", "결과 내용", false]
  ];
  // 이전 버전 양식에만 있던 항목은 저장된 값이 있으면 화면에 보여 준다.
  var TEMPLATE_DISPLAY_KEYS = [["date", "활동 일시"], ["people", "참여 인원"]].concat(
    TEMPLATE_KEYS.map(function (item) { return [item[0], item[1]]; }),
    [["trouble", "어려웠던 점"], ["recommend", "노하우"], ["avoid", "주의할 점"], ["location", "자료 저장 위치"]]
  );
  // V5: 기록 유형(개인/동아리)에 따라 예시 문장을 다르게 보여 준다.
  var ONCE_EXAMPLES = {
    personal: {
      title: "ex. 2025 장흥군 정책 제안 공모전",
      content: "ex.\n[활동 계기·목표] 평소 인구소멸에 관심이 많았고, 장흥군이 노벨 문학도시로 선정되었다는 소식에 흥미를 느낌.\n[진행 과정] 마음 맞는 친구들과 팀을 꾸려 장흥군의 기본 정보와 현황을 조사함. 조사 중 지역의 문제와 장점이 서로 보완 관계가 될 수 있음을 발견함.\n[결과] 노후주택이 많다는 특징과 문화 창작의 중심지라는 점을 연결해, 지속 가능한 문학 창작 플랫폼을 제안함."
    },
    club: {
      title: "ex. 2025 너울 정책 제안 프로젝트",
      content: "ex.\n[활동 계기·목표] 동아리에서 지역 정책을 주제로 팀 프로젝트를 하기로 하고, 관심사가 비슷한 부원끼리 팀을 꾸림.\n[진행 과정] 팀원들끼리 매주 회의를 열어 주제를 상의한 결과, 장흥군의 인구소멸 문제를 다루기로 함. 역할을 나눠 지역 현황과 문화 자원을 조사함.\n[결과] 노후주택과 문학 자원을 연결한 ‘문학 창작 플랫폼’을 정책으로 제안하고, 동아리 발표회에서 공유함."
    }
  };
  function onceMode(route) {
    var mode = route.params.get("mode");
    return mode === "direct" || mode === "template" ? mode : "material";
  }
  function onceScope() {
    return "club";
  }
  function readTemplateFields() {
    var out = {};
    document.querySelectorAll("#activity-template [data-form-key]").forEach(function (el) {
      out[el.getAttribute("data-form-key")] = el.value.trim();
    });
    return out;
  }
  function fillTemplateFields(values) {
    values = values || {};
    document.querySelectorAll("#activity-template [data-form-key]").forEach(function (el) {
      el.value = values[el.getAttribute("data-form-key")] || "";
      el.classList.remove("is-invalid");
    });
  }
  function templateText(values) {
    return "[P∞INFINITE 양식]\n" + TEMPLATE_KEYS.map(function (item) {
      return values[item[0]] ? item[1] + ": " + values[item[0]] : "";
    }).filter(Boolean).join("\n\n");
  }
  function onceGroup(form, existing) {
    var choice = form.elements.groupChoice.value;
    if (choice === "personal" || !choice) {
      // 이전 '기타 활동단체' 이름은 지우지 않고 유지한다.
      return existing && !existing.groupId ? { groupId: "", groupName: existing.groupName || "" } : { groupId: "", groupName: "" };
    }
    if (existing && choice === existing.groupId) return {groupId:existing.groupId, groupName:existing.groupName};
    // V5: 소속 동아리는 너울 / WHY NOT / 행아웃 중 자유롭게 고른다(가입 승인 조건 없음).
    var club = findClub(choice);
    return club ? {groupId:choice,groupName:club.name} : null;
  }
  function yearRangeText() { return "2000~" + new Date().getFullYear() + " 사이로 입력해 주세요"; }
  function yearOk(value) {
    return /^\d{4}$/.test(value) && Number(value) >= 2000 && Number(value) <= new Date().getFullYear();
  }
  // 네 자리를 다 쓰거나 칸을 벗어났을 때 범위를 알려 준다.
  function syncYearHint(input, done) {
    var bad = input.value !== "" && (done || input.value.length >= 4) && !yearOk(input.value);
    var hint = document.getElementById("once-year-hint");
    input.classList.toggle("is-invalid", bad);
    if (hint) { hint.textContent = yearRangeText(); hint.classList.toggle("is-error", bad); }
  }
  function syncOnceChoices(form) {
    document.getElementById("once-other-category-wrap").hidden = form.elements.category.value !== "기타";
    var group = onceGroup(form,findRecord(parseRoute().params.get("id") || ""));
    form.elements.groupName.value = group ? (group.groupName || "") : "";
  }
  // AI 활용 동의는 첨부파일이 있을 때만 보여 준다.
  function syncOnceAI(record) {
    var form = document.getElementById("once-form");
    var has = onceKept(record).some(function (f) { return f.stored; }) || oncePicked.length > 0;
    var wrap = document.getElementById("once-text-ai-wrap");
    if (wrap) wrap.hidden = !has;
    if (!has && form.elements.contentAiConsent) form.elements.contentAiConsent.checked = false;
  }
  function bindOnceDrop() {
    var zone = document.getElementById("once-drop");
    var input = document.getElementById("once-form").elements.files;
    function hasFiles(event) {
      return Array.prototype.indexOf.call((event.dataTransfer && event.dataTransfer.types) || [], "Files") !== -1;
    }
    zone.addEventListener("click", function (event) { if (event.target !== input) input.click(); });
    zone.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); input.click(); }
    });
    input.addEventListener("change", function () { addOnceFiles(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach(function (name) {
      zone.addEventListener(name, function (event) {
        if (!hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        zone.classList.add("is-over");
      });
    });
    zone.addEventListener("dragleave", function (event) {
      if (!zone.contains(event.relatedTarget)) zone.classList.remove("is-over");
    });
    zone.addEventListener("drop", function (event) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      zone.classList.remove("is-over");
      addOnceFiles(event.dataTransfer.files);
    });
    // 박스 밖에 잘못 놓아도 브라우저가 파일을 열지 않게 막는다. (다른 화면의 파일 입력칸은 그대로 둔다.)
    ["dragover", "drop"].forEach(function (name) {
      window.addEventListener(name, function (event) {
        if (!hasFiles(event) || zone.contains(event.target) || (event.target && event.target.type === "file")) return;
        event.preventDefault();
        if (name === "dragover") event.dataTransfer.dropEffect = "none";
      });
    });
  }
  function renderOnce() {
    updateUserUi();
    var route = parseRoute();
    var id = route.params.get("id") || "";
    var mode = onceMode(route);
    var record = id ? findRecord(id) : null;
    var owner = !!(record && record.authorId === currentUser().authorId);
    if (!id && !readClubAuth()) {
      location.hash = "#/record";
      return;
    }
    document.getElementById("once-stepper").innerHTML = stepperHtml(1, owner ? id : "");
    var alertBox = document.getElementById("once-alert");
    var form = document.getElementById("once-form");
    if (id && !owner) {
      form.hidden = true;
      alertBox.hidden = false;
      alertBox.textContent = "이 활동 기록은 현재 계정으로는 수정할 수 없습니다.";
      return;
    }
    if (id && owner && record && !isClubActivityRecord(record)) {
      form.hidden = true;
      alertBox.hidden = false;
      alertBox.textContent = "너울, WHY NOT, 행아웃 활동 기록만 작성 화면에서 엽니다. 그 밖 기록은 삭제하지 않고 이 브라우저에 그대로 두었습니다.";
      return;
    }
    showOnceForm();
    alertBox.hidden = true;
    alertBox.textContent = "";
    var saveNote = document.getElementById("once-status");
    if (saveNote) saveNote.textContent = onceNotice;
    onceNotice = "";
    var submit = document.getElementById("once-submit");
    var hint = document.getElementById("once-hint");
    var lead = document.getElementById("once-lead");
    var key = id + "|" + mode + "|" + currentUser().authorId + "|" + (route.params.get("scope") || "") + "|" + (route.params.get("club") || "");
    if (key === onceRouteKey) return;
    onceRouteKey = key;
    onceRemoved = [];
    oncePicked = [];
    onceDropError([]);
    form.reset();
    var auth = readClubAuth();
    var scope = !id || (owner && record.groupId) || (auth && auth.clubId) ? "club" : onceScope(route, owner ? record : null);
    if (scope !== "club") {
      location.hash = "#/record";
      return;
    }
    document.getElementById("activity-template").hidden = true;
    document.getElementById("once-extra").hidden = true;
    form.elements.contentAiConsent.checked = !!(owner && (record.aiConsent === true || record.attachmentAiConsent === true));
    var examples = ONCE_EXAMPLES[scope] || ONCE_EXAMPLES.personal;
    form.elements.title.placeholder = examples.title;
    form.elements.year.placeholder = "ex. " + new Date().getFullYear();
    var me = currentUser().authorId;
    var groups = [];
    if (scope === "club") {
      DEPT_CLUBS.forEach(function (item) {
        var c = findClub(item.clubId);
        if (c) groups.push({ id: item.clubId, name: item.label, disabled: false });
      });
      if (owner && record.groupId && !groups.some(function (g) { return g.id === record.groupId; })) groups.push({ id: record.groupId, name: recordGroupLabel(record) || record.groupId });
      if (owner) groups.forEach(function (g) { if (g.id === record.groupId) g.disabled = false; });
    } else {
      location.hash = "#/record";
      return;
    }
    form.elements.groupChoice.innerHTML = groups.map(function (g) {
      return '<option value="' + esc(g.id) + '"' + (g.disabled ? " disabled" : "") + ">" + esc(g.name) + (g.disabled ? " (가입 승인 필요)" : "") + "</option>";
    }).join("");
    document.getElementById("once-group-wrap").hidden = true;
    if (scope === "club") {
      var wanted = owner ? record.groupId : ((auth && auth.clubId) || route.params.get("club") || "");
      var firstOpen = groups.filter(function (g) { return !g.disabled; })[0];
      form.elements.groupChoice.value = groups.some(function (g) { return g.id === wanted && !g.disabled; }) ? wanted : (firstOpen ? firstOpen.id : "");
    } else {
      form.elements.groupChoice.value = "";
    }
    var cats = (scope === "club" ? CLUB_CATEGORIES : PERSONAL_CATEGORIES).slice();
    if (owner && record.category && cats.indexOf(record.category) === -1) cats.push(record.category);
    form.elements.category.innerHTML = '<option value="">선택</option>' + cats.map(function (c) {
      var label = NEW_CATEGORIES.indexOf(c) === -1 ? c + " (이전 유형)" : c;
      if (scope !== "club" && c === "동아리 자체 활동") label = c + " (이전 유형)";
      return '<option value="' + esc(c) + '">' + esc(label) + "</option>";
    }).join("");
    form.elements.otherCategory.value = owner ? (record.otherCategory || "") : "";
    // 이전 자료 유형 값이 목록에 없으면 그대로 보존되도록 선택지에 더한다.
    var docSelect = form.elements.documentType;
    Array.prototype.slice.call(docSelect.querySelectorAll("option[data-legacy]")).forEach(function (o) { o.remove(); });
    if (owner && record.documentType && !Array.prototype.some.call(docSelect.options, function (o) { return o.value === record.documentType; })) {
      var legacy = document.createElement("option");
      legacy.value = record.documentType;
      legacy.textContent = record.documentType;
      legacy.setAttribute("data-legacy", "true");
      docSelect.appendChild(legacy);
    }
    if (owner) {
      form.elements.title.value = record.title || "";
      form.elements.year.value = record.year || "";
      form.elements.category.value = record.category || "";
      form.elements.documentType.value = record.documentType || "";
      form.elements.source.value = record.source || "";
      form.elements.externalLink.value = record.externalLink || "";
      form.elements.tags.value = (record.tags || []).join(", ");
      lead.textContent = "저장된 활동 정보를 고칩니다. 저장해도 같은 기록 번호가 유지됩니다.";
      submit.textContent = "다음 단계로";
      hint.textContent = "";
    } else {
      form.elements.documentType.value = mode === "template" ? "P∞INFINITE 양식" : "직접 작성";
      lead.innerHTML = '활동의 기본 정보를 남기고, 참고 자료가 있으면 첨부해 주세요.<br class="pc-br"> 내용은 다음 단계에서 함께 정리해요. 지금은 나만 보는 초안이니 편하게 적어도 괜찮아요!';
      hint.textContent = "";
    }
    hint.hidden = !hint.textContent;
    if (!owner) submit.textContent = "다음 단계로";
    syncOnceChoices(form);
    syncYearHint(form.elements.year, true);
    renderOnceFiles(owner ? record : null);
    if (!owner) applyWindTitle(form);
  }

  function finishOnceSave(record, intent, note) {
    var submit = document.getElementById("once-submit");
    var draftBtn = document.getElementById("once-draft");
    if (submit) submit.disabled = false;
    if (draftBtn) draftBtn.disabled = false;
    var alertBox = document.getElementById("once-alert");
    if (alertBox) alertBox.hidden = true;
    if (intent === "next") {
      onceNotice = "";
      location.hash = "#/trace?id=" + encodeURIComponent(record.recordId);
      return;
    }
    onceNotice = note || "임시저장했습니다. 이 화면에서 이어서 작성할 수 있습니다.";
    showSavedPopup(onceNotice);
    var nextHash = "#/once?id=" + encodeURIComponent(record.recordId) + "&mode=direct";
    if (location.hash !== nextHash) location.hash = nextHash;
    else render();
  }

  function saveOnce(form, intent) {
    intent = intent === "draft" ? "draft" : "next";
    var alertBox = document.getElementById("once-alert");
    var submit = document.getElementById("once-submit");
    var draftBtn = document.getElementById("once-draft");
    function unlockOnce() {
      if (submit) submit.disabled = false;
      if (draftBtn) draftBtn.disabled = false;
    }
    if (!canRecord()) return;
    clearInvalid(form);
    var title = form.elements.title.value.trim();
    var year = form.elements.year.value.trim();
    var messages = [];
    var existingForAuthors = findRecord(parseRoute().params.get("id") || "");
    var coAuthors = existingForAuthors && Array.isArray(existingForAuthors.coAuthors) ? existingForAuthors.coAuthors.slice() : [];
    var auth = readClubAuth();
    if (!existingForAuthors && !auth) {
      messages.push("동아리 인증 후 기록을 저장할 수 있습니다.");
    }
    var selectedGroup = existingForAuthors && existingForAuthors.groupId
      ? { groupId: existingForAuthors.groupId, groupName: existingForAuthors.groupName || clubShortLabel(existingForAuthors.groupId) }
      : null;
    if (!selectedGroup && auth) {
      var club = findClub(auth.clubId);
      selectedGroup = club ? { groupId: club.clubId, groupName: club.name } : { groupId: auth.clubId, groupName: clubShortLabel(auth.clubId) };
    }
    var materialAuthor = existingForAuthors ? materialAuthorLabel(existingForAuthors) : (currentUser().displayName || currentUser().authorId);
    if (!title) {
      messages.push("활동명을 입력해 주세요.");
      form.elements.title.classList.add("is-invalid");
    }
    var keptFiles = existingForAuthors && Array.isArray(existingForAuthors.attachments) ? existingForAuthors.attachments.filter(function (item) {
      return onceRemoved.indexOf(item.fileId) === -1;
    }) : [];
    if (!existingForAuthors && (!selectedGroup || !selectedGroup.groupId)) messages.push("인증한 소속 동아리가 없습니다. 기록 화면에서 다시 인증해 주세요.");
    if (existingForAuthors && !isClubActivityRecord(existingForAuthors)) messages.push("너울, WHY NOT, 행아웃 활동 기록만 수정할 수 있습니다. 저장된 내용은 삭제하지 않았습니다.");
    if (!form.elements.category.value) {
      messages.push("활동 유형을 선택해 주세요.");
      form.elements.category.classList.add("is-invalid");
    }
    if (form.elements.category.value === "기타" && !form.elements.otherCategory.value.trim()) {
      messages.push("기타 활동 유형을 입력해 주세요.");
      form.elements.otherCategory.classList.add("is-invalid");
    }
    if (!year) {
      messages.push("활동연도를 입력해 주세요.");
      form.elements.year.classList.add("is-invalid");
    } else if (!yearOk(year)) {
      messages.push(yearRangeText() + ".");
      form.elements.year.classList.add("is-invalid");
    }
    if (messages.length) {
      alertBox.hidden = false;
      alertBox.textContent = messages.join(" ");
      var firstInvalid = form.querySelector(".is-invalid");
      if (form.querySelector("#once-extra .is-invalid")) document.getElementById("once-extra").open = true;
      if (firstInvalid) { var details = firstInvalid.closest("details"); if (details) details.open = true; firstInvalid.focus(); }
      return;
    }
    if (state.recordsMode !== "ok") {
      alertBox.hidden = false;
      alertBox.textContent = state.recordsMode === "corrupt"
        ? "기존 저장 기록을 읽지 못해 새 기록을 덮어쓰지 않았습니다."
        : "서버에 기록을 저장하지 못했습니다.";
      return;
    }
    var route = parseRoute();
    var existing = findRecord(route.params.get("id") || "");
    if (route.params.get("id") && (!existing || existing.authorId !== currentUser().authorId)) {
      alertBox.hidden = false;
      alertBox.textContent = "이 기록을 수정할 수 없습니다.";
      return;
    }
    submit.disabled = true;
    if (draftBtn) draftBtn.disabled = true;
    var recordId = existing ? existing.recordId : nextRecordId();
    var files = oncePicked.slice();
    Promise.all(files.map(function (file) { return storeAttachment(recordId, file); })).then(function (added) {
      var group = selectedGroup;
      var tags = existing ? (existing.tags || []).slice() : [];
      var source = existing ? (existing.source || "") : "";
      var externalLink = existing ? (existing.externalLink || "") : "";
      var now = new Date().toISOString();
      var aiOn = form.elements.contentAiConsent.checked === true;
      var attachments = keptFiles.concat(added);
      // 예전에 직접 작성한 내용은 그대로 둔다.
      var content = existing ? (existing.originalContent || "") : "";
      var filesChanged = !!(added.length || onceRemoved.length);
      var attachmentAiConsent = aiOn && attachments.some(function (file) { return file.stored; });
      var attachmentAiFileIds = attachmentAiConsent ? attachments.filter(function (file) { return file.stored; }).map(function (file) { return file.fileId; }) : [];
      var docType = existing && !filesChanged ? (existing.documentType || "") : (attachments.length ? "활동보고서" : "직접 작성");
      var entryMode = existing && !filesChanged ? (existing.entryMode || "") : (attachments.length ? "material" : "direct");
      var prior = existing ? cloneRecord(existing) : null;
      function cleanupNewFiles(){added.filter(function(f){return f.stored;}).forEach(function(f){deleteStoredFile(recordId,f.fileId);});}
      function cleanupRemovedFiles(){onceRemoved.forEach(function(fileId){deleteStoredFile(recordId,fileId);});}
      if (existing) {
        var next = {
          title: title,
          materialAuthor: materialAuthor, coAuthors: coAuthors, otherCategory: form.elements.category.value === "기타" ? form.elements.otherCategory.value.trim() : "",
          year: year,
          category: form.elements.category.value,
          documentType: docType,
          originalContent: content,
          source: source,
          externalLink: externalLink,
          groupName: group.groupName,
          groupId: group.groupId,
          tags: tags,
          attachments: attachments,
          entryMode: entryMode
        };
        var changed = ["title", "year", "category", "documentType", "originalContent", "source", "externalLink", "groupName", "groupId", "materialAuthor", "otherCategory", "entryMode"].some(function (key) {
          return String(key === "materialAuthor" ? materialAuthorLabel(existing) : existing[key] || "") !== String(next[key] || "");
        }) || JSON.stringify(existing.tags || []) !== JSON.stringify(tags) || JSON.stringify((existing.attachments || []).map(function (item) { return item.fileId; })) !== JSON.stringify(next.attachments.map(function (item) { return item.fileId; }));
        var wasPublic = publicationActive(existing);
        Object.keys(next).forEach(function (key) { existing[key] = next[key]; });
        existing.attachmentAiConsent = !!attachmentAiConsent; existing.attachmentAiFileIds = attachmentAiFileIds;
        existing.aiConsent = aiOn;
        // 지운 파일에서 나온 내용일 수 있어 '자료로 알아보기'를 비운다.
        if (onceRemoved.length && existing.keyQuestions) existing.keyQuestions = [];
        existing.updatedAt = now;
        var reset = false;
        if (changed && wasPublic) {
          applyReset(existing);
          reset = true;
        }
        if (!persistRecords()) {
          restoreRecord(existing, prior); cleanupNewFiles();
          alertBox.hidden = false;
          alertBox.textContent = "서버에 기록을 저장하지 못했습니다.";
          unlockOnce();
          return;
        }
        cleanupRemovedFiles();
        onceRemoved = [];
        oncePicked = [];
        onceRouteKey = "";
        onceSavedId = existing.recordId;
        var keptNote = "임시저장했습니다. 이 화면에서 이어서 작성할 수 있습니다.";
        if (reset) keptNote += " 내용이 바뀌어 공개 상태는 비공개 초안으로 되돌아갔습니다.";
        var failedExisting = added.filter(function (file) { return !file.stored; });
        if (failedExisting.length) keptNote += " 보관하지 못한 파일: " + failedExisting.map(function (file) { return file.name; }).join(", ") + ".";
        finishOnceSave(existing, intent, keptNote);
        return;
      } else {
        var created = {
          recordId: recordId,
          authorId: currentUser().authorId,
          materialAuthor: materialAuthor, coAuthors: coAuthors, otherCategory: form.elements.category.value === "기타" ? form.elements.otherCategory.value.trim() : "",
          groupId: group.groupId,
          groupName: group.groupName,
          title: title,
          year: year,
          category: form.elements.category.value,
          documentType: docType,
          originalContent: content,
          source: source,
          externalLink: externalLink,
          tags: tags,
          attachments: attachments,
          entryMode: entryMode,
          aiConsent: aiOn, attachmentAiConsent: !!attachmentAiConsent, attachmentAiFileIds: attachmentAiFileIds,
          situation: "",
          difficulty: "",
          action: "",
          lesson: "",
          authorVerified: false,
          shareConsent: false,
          visibility: "private",
          status: "draft",
          createdAt: now,
          updatedAt: now
        };
        state.records.push(created);
        if (!persistRecords()) {
          state.records.pop(); cleanupNewFiles();
          alertBox.hidden = false;
          alertBox.textContent = "서버에 기록을 저장하지 못했습니다. 새로고침하면 입력 내용이 사라집니다.";
          unlockOnce();
          return;
        }
        oncePicked = [];
        onceRouteKey = "";
        onceSavedId = created.recordId;
        var createdNote = "임시저장했습니다. 이 화면에서 이어서 작성할 수 있습니다.";
        var failedNew = added.filter(function (file) { return !file.stored; });
        if (failedNew.length) createdNote += " 보관하지 못한 파일: " + failedNew.map(function (file) { return file.name; }).join(", ") + ".";
        finishOnceSave(created, intent, createdNote);
      }
    }).catch(function () {
      unlockOnce();
      alertBox.hidden = false;
      alertBox.textContent = "파일을 확인하는 중 문제가 생겨 저장하지 않았습니다.";
    });
  }

  function traceFields(form) {
    var fields = {};
    TEXT_KEYS.forEach(function (key) {
      var el = form.elements[key];
      fields[key] = el ? el.value.trim() : "";
    });
    fields.keyQuestions = cleanKeyQuestions(Array.prototype.map.call(form.querySelectorAll(".kq"), function (box) {
      return { q: box.querySelector('[data-kq="q"]').value, a: box.querySelector('[data-kq="a"]').value };
    }));
    fields.problems = Array.prototype.map.call(form.querySelectorAll(".problem"), function (box) {
      function read(name) { return box.querySelector('[data-field="' + name + '"]').value.trim(); }
      return {
        tags: Array.prototype.filter.call(box.querySelectorAll("[data-tag]"), function (c) { return c.checked; }).map(function (c) { return c.value; }),
        what: read("what"), how: read("how"), result: read("result")
      };
    });
    return fields;
  }

  function traceDirty() {
    var form = document.getElementById("trace-form");
    if (!form) return false;
    var record = findRecord(form.getAttribute("data-id"));
    if (!record) return false;
    return traceSnapshot(record) !== traceSnapshot(traceFields(form));
  }

  function traceHowNote(fields) {
    return traceRequired(fields).missing.indexOf("어떻게 해결했나요") === -1 ? "" : " '어떻게 해결했나요?'가 비어 있어요. 다음 단계로 가려면 채워주세요.";
  }

  function commitTrace() {
    var form = document.getElementById("trace-form");
    var status = document.getElementById("trace-status");
    if (!form || !status) return false;
    var record = findRecord(form.getAttribute("data-id"));
    if (!record || record.authorId !== currentUser().authorId) {
      status.textContent = "작성자만 이 기록을 저장할 수 있습니다.";
      return false;
    }
    var fields = traceFields(form);
    var changed = traceSnapshot(record) !== traceSnapshot(fields);
    if (!changed) {
      if (state.recordsMode !== "ok") {
        status.textContent = "서버에 기록을 저장하지 못했습니다.";
        return false;
      }
      status.textContent = "임시저장했습니다." + traceHowNote(fields);
      showSavedPopup(status.textContent);
      return true;
    }
    if (state.recordsMode !== "ok") {
      status.textContent = state.recordsMode === "corrupt"
        ? "기존 저장 기록을 읽지 못해 덮어쓰지 않았습니다."
        : "서버에 기록을 저장하지 못했습니다.";
      return false;
    }
    var snap = cloneRecord(record);
    var wasPublic = publicationActive(record);
    TEXT_KEYS.forEach(function (key) {
      var next = fields[key];
      if (key === "action" && !next && isAiMissingHint(answerText(record, key))) return;
      if (!next && record[key] === undefined) return;
      record[key] = next;
    });
    record.problems = problemsOf({ problems: fields.problems });
    if (fields.keyQuestions.length || record.keyQuestions !== undefined) record.keyQuestions = fields.keyQuestions;
    // 예전 항목(difficulty·situation·lesson)은 지우지 않고 그대로 둔다.
    record.updatedAt = new Date().toISOString();
    var reset = false;
    if (wasPublic) {
      applyReset(record);
      reset = true;
    }
    if (!persistRecords()) {
      restoreRecord(record, snap);
      status.textContent = "서버에 기록을 저장하지 못했습니다.";
      return false;
    }
    status.textContent = (reset
      ? "임시저장했습니다. 내용이 바뀌어 비공개 초안으로 되돌렸습니다."
      : "임시저장했습니다.") + traceHowNote(fields);
    showSavedPopup(status.textContent);
    return true;
  }

  var openCardId = "";
  var openCardTools = false;      // MY ARCHIVE·#/card 주소로 연 팝업: 내 카드면 수정 버튼·수정 요청 사유
  var cardReturn = "";            // #/card 주소로 넘어오기 직전 화면
  var cardFallback = "#/";        // 주소로 바로 들어왔을 때 뒤에 둘 화면
  var shownView = "";
  var ICON_DOWN = '<svg class="xp-down" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  var ICON_FOLDER = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7.5V6a1.5 1.5 0 0 1 1.5-1.5H9l2 2.5h8.500A1.500 1.500 0 0 1 21 8.500V18a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18z"/></svg>';
  function popupPara(text) { return '<p class="xp-text">' + esc(cardPhrase(text)) + "</p>"; }
  function popupSub(label, text) {
    return text ? '<p class="xp-sub"><span>' + label + "</span>" + esc(cardPhrase(text)) + "</p>" : "";
  }
  function popupSection(number, title, body) {
    return body ? '<section class="xp-section"><h3><span class="xc-pill">' + number + "</span>" + title + "</h3>" + body + "</section>" : "";
  }
  function popupProblems(record, legacy) {
    return problemsOf(record).map(function (p) {
      function box(kind, label, body, tags) {
        return '<div class="xp-box"><p class="xp-box-head"><span class="xc-pill ' + kind + '">' + label + "</span>" +
          (tags && tags.length ? '<small>' + esc(tags.join(" · ")) + "</small>" : "") + "</p>" + body + "</div>";
      }
      // 예전 기록은 섹션 제목이 '어려움'이라 01·03처럼 본문 글만 둔다.
      if (legacy && !p.how) return popupPara(p.what);
      var first = p.what || (!p.how && (p.result || p.tags.length))
        ? box("is-problem", legacy ? "어려움" : "문제", (p.what ? popupPara(p.what) : "") + (p.how ? "" : popupSub("결과", p.result)), p.tags)
        : "";
      var second = p.how ? box("", "해결", popupPara(p.how) + popupSub("결과", p.result)) : "";
      return '<div class="xp-pair">' + first + (first && second ? ICON_DOWN : "") + second + "</div>";
    }).join("");
  }
  // 참고 자료: 자료 핵심 요약 · 첨부파일(공유 동의·권한이 있을 때만) · 자료로 알아보기
  function popupMaterials(record, opts) {
    var user = currentUser();
    var owner = !opts.asOthers && !!user.authorId && record.authorId === user.authorId;
    var files = storedFiles(record);
    var parts = "";
    var summary = textOf(record, "summary");
    if (summary) parts += '<div class="xp-material"><h4>자료 핵심 요약</h4>' + popupPara(summary) + "</div>";
    if (files.length && !opts.noFiles && (owner || record.fileShareConsent === true)) {
      if (canDownloadFiles(record, user)) {
        parts += '<div class="xp-material detail-files"><h4>첨부파일</h4>' + files.map(function (file) {
          return '<button type="button" class="text-btn" data-download-file="' + esc(file.fileId) + '" data-record="' + esc(record.recordId) + '">' + esc(file.name) + " 내려받기</button>";
        }).join("") + '<span class="field-hint" id="' + (opts.statusId || "modal-file-status") + '" role="status"></span></div>';
      } else if (!user.authorId && record.anonymous !== true) {
        parts += '<div class="xp-material"><h4>첨부파일</h4><p class="xp-text">' + files.length + '개 · <a class="text-link" href="#/login?next=' + encodeURIComponent("#/card/" + record.recordId) + '">로그인</a> 후 내려받을 수 있어요.</p></div>';
      }
    }
    var qa = cleanKeyQuestions(record.keyQuestions);
    if (qa.length) {
      parts += '<details class="xp-material xp-qa"><summary>자료로 알아보기 Q&amp;A ' + qa.length + "개</summary>" + qa.map(function (item) {
        return '<div class="story-qa"><p class="story-q">Q. ' + esc(item.q) + "</p><p>" + esc(cardPhrase(item.a)) + "</p></div>";
      }).join("") + "</details>";
    }
    return parts ? '<section class="xp-materials"><h3>' + ICON_FOLDER + "참고 자료</h3>" + parts + "</section>" : "";
  }
  // 팝업(미리보기 포함): 활동 개요 → 문제와 해결 → 다음 사람을 위한 조언
  function cardReturnedHtml(record) {
    var reason = shownReason(record.reviewReason || record.reviewComment);
    return '<p class="xp-return"><span class="xc-pill">수정 요청</span>' + (reason ? "<span>사유: " + esc(reason) + "</span>" : "") + "</p>";
  }
  // 내 카드 아래쪽: 기존 '내 기록 관리'(공개 범위)와 MY ARCHIVE의 수정·이어 쓰기 동작 그대로
  function cardOwnerHtml(record) {
    var key = phaseKey(record);
    var edit = key === "pending" ? "" : '<a class="btn btn-blue" href="' + (key === "writing" ? continueHref(record) : editHref(record)) + '">수정하기</a>';
    return '<div class="xp-owner"><a class="text-link" href="#/passport?id=' + encodeURIComponent(record.recordId) + '">내 기록 관리 →</a>' + edit + "</div>";
  }
  function cardModalHtml(record, preview, opts) {
    opts = opts || {};
    var mine = !!opts.tools && !!currentUser().authorId && record.authorId === currentUser().authorId;
    var legacy = isLegacyStory(record);
    var next = textOf(record, "nextTime");
    var lesson = textOf(record, "lesson");
    var overview = textOf(record, "action");
    var facts = [["내 역할", textOf(record, "myRole")], ["기간·인원", textOf(record, "period")], ["결과물·성과", textOf(record, "output")]].filter(function (f) { return f[1]; });
    var advice = next || lesson ? (legacy || next ? popupPara(next || lesson) : popupSub("배운 점", lesson)) +
      (next && lesson ? popupSub("배운 점", lesson) : "") : "";
    advice += popupSub("도움 된 자료·도구·연락처", textOf(record, "resources"));
    var meta = [recordGroupLabel(record) || "소속 미기록", authorLabel(record), record.year || "연도 미기록"].join(" · ");
    var actions = preview || opts.peek || isAdmin() ? "" : cardActionsHtml(record, true);
    return '<div class="xp">' + (mine && phaseKey(record) === "returned" ? cardReturnedHtml(record) : "") +
      '<div class="xp-top"><span class="xc-pill">' + esc(categoryLabel(record) || "유형 미기록") + "</span>" +
      (preview && !opts.page ? '<small>경험카드 미리보기</small>' : "") + "</div>" +
      '<p class="xp-title">' + esc(record.title || "제목 없음") + "</p>" +
      '<p class="xp-meta">' + esc(meta) + "</p>" +
      (facts.length ? '<dl class="xp-facts">' + facts.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + esc(f[1]) + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<hr class="xp-line">' +
      popupSection("01", legacy ? "활동" : "활동 개요", overview ? popupPara(overview) : "") +
      popupSection("02", legacy ? "어려움" : "문제와 해결", popupProblems(record, legacy)) +
      popupSection("03", legacy ? "배운 점" : "다음 사람을 위한 조언", advice) +
      popupMaterials(record, { asOthers: opts.page, noFiles: opts.peek, statusId: opts.page ? "passport-file-status" : "" }) +
      (preview || opts.peek ? "" : recommendButtonsHtml(record)) +
      (actions ? '<div class="xp-foot">' + actions + "</div>" : "") +
      (mine ? cardOwnerHtml(record) : "") + "</div>";
  }
  // 팝업 머리에는 닫기(X)만 둔다. 동작 버튼은 맨 아래.
  function fillCardModal(record) {
    var body = document.getElementById("card-modal-body");
    var qaOpen = !!body.querySelector(".xp-qa[open]") && openCardId === record.recordId;
    document.getElementById("card-modal-actions").innerHTML = "";
    body.innerHTML = cardModalHtml(record, false, { tools: openCardTools, peek: !canView(record, currentUser()) });
    if (qaOpen && body.querySelector(".xp-qa")) body.querySelector(".xp-qa").open = true;
  }
  function openCardModal(id, tools) {
    var record = findRecord(id);
    // tools 로 열 때만 관리자·지도교수의 '내용만 보기'(검토 중·수정 요청 카드)를 허용한다.
    if (!record || !(canView(record, currentUser()) || (tools && staffPeek(record)))) return;
    openCardId = id;
    openCardTools = !!tools;
    document.querySelector("#card-modal .modal-card").classList.remove("is-wide");
    document.querySelector("#card-modal .modal-card").classList.add("is-card");
    document.getElementById("card-modal-body").innerHTML = "";
    document.getElementById("card-modal-title").textContent = record.title;
    fillCardModal(record);
    document.getElementById("card-modal").hidden = false;
    document.querySelector("#card-modal .modal-card").scrollTop = 0;
    document.getElementById("card-modal-close").focus();
  }

  function openPreview() {
    openCardId = "";
    document.getElementById("card-modal-title").textContent = "경험카드 미리보기";
    document.getElementById("card-modal-actions").innerHTML = "";
    var form = document.getElementById("trace-form");
    if (!form) return;
    var record = findRecord(form.getAttribute("data-id"));
    if (!record) return;
    document.querySelector("#card-modal .modal-card").classList.add("is-card");
    var copy = cloneRecord(record);
    var fields = traceFields(form);
    Object.keys(fields).forEach(function (key) { copy[key] = fields[key]; });
    copy.difficulty = "";
    copy.situation = "";
    document.getElementById("card-modal-body").innerHTML = cardModalHtml(copy, true);
    document.getElementById("card-modal").hidden = false;
    document.getElementById("card-modal-close").focus();
  }

  function closePreview() {
    closeWindZoom();
    closeWindModal();
    var modal = document.getElementById("card-modal");
    if (modal) {
      modal.hidden = true;
      var wide = modal.querySelector(".modal-card");
      if (wide) wide.classList.remove("is-wide", "is-card");
    }
    openCardId = "";
    openCardTools = false;
  }

  // 닫기(X·바깥·Esc): #/card/… 주소로 열었을 때는 주소도 뒤 화면으로 돌려놓는다.
  function dismissCard() {
    var modal = document.getElementById("card-modal");
    var wasOpen = !!modal && !modal.hidden;
    closePreview();
    if (!wasOpen || parseRoute().view !== "detail") return;
    if (cardReturn) window.history.back();
    else location.replace(cardFallback);
  }

  function openLeave(target) {
    leaveTarget = target;
    document.getElementById("leave-modal").hidden = false;
    document.getElementById("leave-save").focus();
  }

  function closeLeave() {
    leaveTarget = "";
    var modal = document.getElementById("leave-modal");
    if (modal) modal.hidden = true;
  }

  function showSavedPopup(message) {
    var modal = document.getElementById("saved-modal");
    var text = document.getElementById("saved-modal-text");
    if (!modal || !text) {
      window.alert(message || "임시저장했습니다.");
      return;
    }
    text.textContent = message || "임시저장했습니다.";
    modal.hidden = false;
    var ok = document.getElementById("saved-modal-ok");
    if (ok) ok.focus();
  }

  function closeSavedPopup() {
    var modal = document.getElementById("saved-modal");
    if (modal) modal.hidden = true;
  }

  function passportChoice(form) {
    var selected = form.querySelector('input[name="visibility"]:checked');
    return selected ? selected.value : "private";
  }

  function passportAnon(form) {
    var picked = form.querySelector('input[name="nameMode"]:checked');
    return !!picked && picked.value === "anon";
  }

  function syncPassport(form) {
    var visibility = passportChoice(form);
    var consents = document.getElementById("passport-consents");
    if (consents) consents.hidden = visibility === "private";
    var anonNow = passportAnon(form);
    var anonNote = document.getElementById("passport-anon-note");
    var fileRow = document.getElementById("passport-file-share");
    if (anonNote) anonNote.hidden = !anonNow;
    if (fileRow) fileRow.hidden = anonNow;
    var button = document.getElementById("passport-final");
    if (!button) return;
    button.textContent = passportFinalLabel(visibility, findRecord(form.getAttribute("data-id")));
    var scopeNote = document.getElementById("passport-scope-note");
    var scopeRecord = findRecord(form.getAttribute("data-id") || "");
    if (scopeNote && scopeRecord) scopeNote.textContent = passportScopeNote(scopeRecord, visibility);
    var preview = document.getElementById("passport-preview");
    if (preview && scopeRecord) {
      var qaOpen = !!preview.querySelector(".xp-qa[open]");
      preview.innerHTML = passportPreviewHtml(scopeRecord, visibility, anonNow, !!(form.elements.fileShareConsent && form.elements.fileShareConsent.checked));
      if (qaOpen && preview.querySelector(".xp-qa")) preview.querySelector(".xp-qa").open = true;
    }
    var clubInput = form.querySelector('input[value="club"]');
    var clubOk = visibility !== "club" || (clubInput && !clubInput.disabled);
    var verified = form.elements.authorVerified.checked === true;
    var shared = visibility === "private" || (form.elements.shareConsent.checked && form.elements.rightsConfirmed.checked);
    button.disabled = !(verified && shared && clubOk && traceComplete(findRecord(form.getAttribute("data-id")) || {}));
  }

  function commitPassport(finalSave) {
    var form = document.getElementById("passport-form");
    var status = document.getElementById("passport-status");
    if (!form || !status) return false;
    var record = findRecord(form.getAttribute("data-id"));
    if (!record || record.authorId !== currentUser().authorId) {
      status.textContent = "작성자만 이 기록을 저장할 수 있습니다.";
      return false;
    }
    if (state.recordsMode !== "ok") {
      status.textContent = state.recordsMode === "corrupt"
        ? "기존 저장 기록을 읽지 못해 덮어쓰지 않았습니다."
        : "서버에 기록을 저장하지 못했습니다.";
      return false;
    }
    var visibility = passportChoice(form);
    var verified = form.elements.authorVerified.checked === true;
    var share = form.elements.shareConsent.checked === true;
    var rights = form.elements.rightsConfirmed.checked === true;
    var anonymous = visibility !== "private" && passportAnon(form);
    var fileShare = !anonymous && !!(form.elements.fileShareConsent && form.elements.fileShareConsent.checked) && storedFiles(record).length > 0;
    var clubInput = form.querySelector('input[value="club"]');
    if (finalSave) {
      if (!traceComplete(record)) {status.textContent="P-TRACE 필수항목을 먼저 작성해 주세요.";return false;}
      if (!verified) {
        status.textContent = "경험카드 내용을 확인해 주세요.";
        return false;
      }
      if (visibility === "club" && (!record.groupId || (clubInput && clubInput.disabled))) {
        status.textContent = "소속 동아리가 있는 기록만 동아리원에게 공개할 수 있습니다.";
        return false;
      }
      if (visibility !== "private" && (!share || !rights)) {
        status.textContent = "공유 동의와 개인정보·저작권 확인이 필요합니다.";
        return false;
      }
    }
    var snap = cloneRecord(record);
    if (!finalSave) {
      record.passportDraft = {
        authorVerified: verified,
        visibility: visibility,
        shareConsent: visibility === "private" ? false : share,
        rightsConfirmed: visibility === "private" ? false : rights,
        fileShareConsent: visibility === "private" ? false : fileShare,
        anonymous: anonymous
      };
    } else {
      record.passportDraft = null;
      record.authorVerified = true;
      record.anonymous = anonymous;
      record.fileShareConsent = visibility !== "private" && fileShare;
      if (heldByAdmin(record)) record.needsReview = true;
      record.reviewAction = "";
      if (visibility === "private") {
        record.shareConsent = false;
        record.rightsConfirmed = false;
        record.visibility = "private";
        record.status = "draft";
      } else if (visibility === "club") {
        record.shareConsent = true;
        record.rightsConfirmed = true;
        record.visibility = "club";
        // 동아리 공개는 검토 없이 바로. 단, 관리자가 중단했던 기록은 검토를 거친다.
        record.status = heldByAdmin(record) ? "pending" : "approved";
      } else {
        record.shareConsent = true;
        record.rightsConfirmed = true;
        record.visibility = "department";
        record.status = "pending";
      }
    }
    record.updatedAt = new Date().toISOString();
    if (!persistRecords()) {
      restoreRecord(record, snap);
      status.textContent = "서버에 기록을 저장하지 못했습니다.";
      return false;
    }
    if (!finalSave) {
      status.textContent = "임시저장했습니다. 공개 범위는 아직 반영하지 않았습니다.";
      showSavedPopup(status.textContent);
      return true;
    }
    passportNotice = { id: record.recordId, kind: visibility === "club" && record.status === "pending" ? "clubReview" : visibility };
    render();
    return true;
  }

  function renderFaq(params) {
    var form = document.getElementById("contact-form");
    if (form) {
      if (params.get("type") === "error") form.elements.type.value = "오류 신고";
      else if (params.get("tab") === "contact") form.elements.type.value = "관리자 문의";
    }
    if (params.get("tab") === "contact") {
      var contact = document.getElementById("contact");
      window.setTimeout(function () { if (contact) contact.scrollIntoView({ block: "start" }); }, 0);
    }
    var cats = document.getElementById("faq-cats");
    var list = document.getElementById("faq-list");
    if (!cats || !list) return;
    var q = (params.get("q") || "").trim();
    var cat = params.get("cat") || "";
    var input = document.getElementById("faq-q");
    if (input && document.activeElement !== input) input.value = q;
    var names = ["전체"].concat(FAQ_CATEGORIES);
    cats.innerHTML = names.map(function (name) {
      var on = (name === "전체" && !cat) || name === cat;
      var href = "#/faq" + (name === "전체" ? (q ? "?q=" + encodeURIComponent(q) : "") : "?cat=" + encodeURIComponent(name) + (q ? "&q=" + encodeURIComponent(q) : ""));
      return "<a href=\"" + href + "\"" + (on ? " aria-current=\"true\"" : "") + ">" + esc(name) + "</a>";
    }).join("");
    var needle = q.toLowerCase();
    var items = state.faqs.filter(function (item) {
      return item && !item.archived && item.publicationStatus === "published";
    }).filter(function (item) {
      if (cat && item.category !== cat) return false;
      if (!needle) return true;
      return (item.question + " " + item.answer + " " + (item.keywords || []).join(" ")).toLowerCase().indexOf(needle) !== -1;
    }).sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); });
    var focusId = params.get("id") || "";
    list.innerHTML = items.length ? items.map(function (item) {
      var opened = item.faqId === focusId;
      return "<article class=\"faq-item\" id=\"faq-item-" + esc(item.faqId) + "\"><button type=\"button\" class=\"faq-q\" aria-expanded=\"" + (opened ? "true" : "false") + "\" aria-controls=\"faq-a-" + esc(item.faqId) + "\">" + esc(item.question) + "</button>" +
        "<div class=\"faq-a\" id=\"faq-a-" + esc(item.faqId) + "\" role=\"region\"" + (opened ? "" : " hidden") + "><p>" + esc(item.answer) + "</p></div></article>";
    }).join("") : "<p class=\"empty\">표시할 이용 안내가 없습니다.</p>";
    if (focusId) {
      var node = document.getElementById("faq-item-" + focusId);
      if (node) window.setTimeout(function () { node.scrollIntoView({ block: "start" }); }, 0);
    }
  }

  var QA_CATEGORIES = ["공모전", "대외활동", "학과 주최 및 연계 활동", "기타"];
  var qaUi = { notice: "", editAnswer: "", editComment: "", busy: false };
  var askUi = { activeId: "", sideOpen: false, notice: "", draft: "", unsaved: null, justSent: false, focusMessageId: "", tab: "chat", homeCat: "", qaDraft: "" };

  function persistNamed(mode, key, items) {
    if (state[mode] !== "ok") return false;
    var wrote = safeSet(key, JSON.stringify(items));
    if (!wrote) {
      state[mode] = "unavailable";
      showBanner();
    }
    return wrote;
  }

  function nextSerial(list, field, prefix) {
    var max = 0;
    list.forEach(function (item) {
      var match = new RegExp("^" + prefix + "(\\d+)$").exec(item && item[field] || "");
      if (match) max = Math.max(max, parseInt(match[1], 10));
    });
    return prefix + String(max + 1).padStart(2, "0");
  }

  function findQuestion(id) {
    return state.questions.filter(function (item) { return item.questionId === id; })[0] || null;
  }

  function findAnswer(id) {
    return state.answers.filter(function (item) { return item.answerId === id; })[0] || null;
  }

  function userLabel(id) {
    var member = findMember(id);
    if (!member) return id;
    var clubs = activeClubs(id).map(function (club) { return club.name; });
    return member.userId + " · " + member.displayName + (clubs.length ? " · " + clubs.join(", ") : "");
  }

  function fileSizeText(size) {
    var n = Number(size) || 0;
    if (n < 1024) return n + "B";
    if (n < 1048576) return Math.round(n / 1024) + "KB";
    return (n / 1048576).toFixed(1) + "MB";
  }

  function publicAnswers(questionId) {
    return state.answers.filter(function (item) {
      return item.questionId === questionId && item.publicationStatus === "published";
    });
  }

  function questionStatus(question) {
    if (!question || question.publicationStatus === "draft") return "임시저장";
    if (question.publicationStatus === "withdrawn") return "게시 중단";
    var answers = publicAnswers(question.questionId);
    if (question.acceptedAnswerId && answers.some(function (item) { return item.answerId === question.acceptedAnswerId; })) return "채택 완료";
    if (answers.length) return "답변 있음";
    return "답변 대기";
  }

  function questionVisible(question, user) {
    if (!question) return false;
    if (question.authorId === user.authorId) return true;
    return question.publicationStatus === "published";
  }

  function verifyLabel(answer) {
    if (!answer || answer.verificationStatus === "pending") return "검토 대기";
    if (answer.verificationStatus === "verified") return "검토 완료";
    if (answer.verificationStatus === "returned") return "수정 요청";
    return "미검토";
  }

  function clearReview(answer) {
    answer.verificationStatus = "none";
  }

  function qaStamp(question, answer) {
    return [
      question.updatedAt, question.title, question.content, question.knowledgeReuseConsent, question.publicationStatus,
      answer.updatedAt, answer.content, answer.knowledgeReuseConsent, answer.publicationStatus
    ].join("\u001f");
  }

  function readStoredItem(key, field, id) {
    var got = safeGet(key);
    if (!got.ok || got.value == null) return null;
    try {
      var list = JSON.parse(got.value);
      if (!Array.isArray(list)) return null;
      return list.filter(function (item) { return item && item[field] === id; })[0] || null;
    } catch (err) {
      return null;
    }
  }

  function sharedLinks(links, owner) {
    return (links || []).filter(function (link) {
      if (!link || !link.url) return false;
      if (owner) return true;
      return link.shared === true && link.rightsConfirmed === true;
    });
  }

  function sharedFiles(files, owner) {
    return (files || []).filter(function (file) {
      if (!file) return false;
      if (owner) return true;
      return file.shared === true && file.rightsConfirmed === true;
    });
  }

  function linkHtml(links, owner) {
    var list = sharedLinks(links, owner);
    if (!list.length) return "";
    return "<ul class=\"plain-list\">" + list.map(function (link) {
      var note = owner && !(link.shared && link.rightsConfirmed) ? " · 비공개" : "";
      return "<li><a href=\"" + esc(link.url) + "\" rel=\"noopener noreferrer\">" + esc(link.url) + "</a>" + note + "</li>";
    }).join("") + "</ul>";
  }

  function fileHtml(files, owner, parentId) {
    var list = sharedFiles(files, owner);
    if (!list.length) return "";
    return "<ul class=\"plain-list\">" + list.map(function (file) {
      var stateText = file.stored ? fileSizeText(file.size) : "보관되지 않음";
      var privacy = owner && !(file.shared && file.rightsConfirmed) ? " · 비공개" : "";
      var open = file.stored
        ? " <button type=\"button\" class=\"btn btn-line\" data-parent=\"" + esc(parentId) + "\" data-qa-file=\"" + esc(file.fileId) + "\">열기</button>"
        : "";
      return "<li>" + esc(file.name) + " · " + stateText + privacy + open + "</li>";
    }).join("") + "</ul>";
  }

  function storeQaFile(parentId, file) {
    var fileId = "QF" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var meta = { fileId: fileId, name: file.name, mime: file.type || "application/octet-stream", size: file.size, stored: false, shared: false, rightsConfirmed: false };
    if (file.size > FILE_LIMIT) {
      meta.note = "8MB를 넘어 보관하지 않았습니다.";
      return Promise.resolve(meta);
    }
    return idbPut("qa:" + parentId + ":" + fileId, { name: file.name, mime: meta.mime, blob: file }).then(function () {
      meta.stored = true;
      return meta;
    }).catch(function () {
      meta.note = "이 브라우저에 보관하지 못했습니다.";
      return meta;
    });
  }

  function deleteQaFile(parentId, fileId) {
    return deleteStoredFile("qa:" + parentId, fileId);
  }

  function openQaFile(parentId, fileId) {
    var question = findQuestion(parentId);
    var answer = findAnswer(parentId);
    var ownerId = question ? question.authorId : answer ? answer.authorId : "";
    var files = question ? question.attachments : answer ? answer.attachments : [];
    var file = (files || []).filter(function (item) { return item.fileId === fileId; })[0];
    var mine = currentUser().authorId === ownerId;
    if (!file || !file.stored || (!mine && !(file.shared && file.rightsConfirmed))) return;
    idbGet("qa:" + parentId + ":" + fileId).then(function (data) {
      if (!data || !data.blob) return;
      var url = URL.createObjectURL(data.blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = data.name || file.name || "file";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
  }

  function qaQuery(params, changes) {
    changes = changes || {};
    var next = new URLSearchParams();
    ["q", "cat", "status", "sort"].forEach(function (key) {
      var value = Object.prototype.hasOwnProperty.call(changes, key) ? changes[key] : (params.get(key) || "");
      if (value && value !== "all" && value !== "new") next.set(key, value);
    });
    var qs = next.toString();
    return "#/qa" + (qs ? "?" + qs : "");
  }

  function renderQa(route) {
    var root = document.getElementById("qa-root");
    if (!root) return;
    if (route.path === "/qa/new" || route.path === "/qa/edit") root.innerHTML = qaFormHtml(route);
    else if (route.path.indexOf("/qa/q/") === 0) root.innerHTML = qaDetailHtml(decodeURIComponent(route.path.split("/")[3] || ""));
    else root.innerHTML = qaListHtml(route.params);
    syncQaConditional(document.getElementById("qa-form"));
    syncQaConditional(document.getElementById("qa-answer-form"));
  }

  function qaListHtml(params) {
    var q = (params.get("q") || "").trim();
    var cat = params.get("cat") || "";
    var status = params.get("status") || "";
    var sort = params.get("sort") || "new";
    var rows = state.questions.filter(function (item) { return item.publicationStatus === "published"; });
    rows = rows.filter(function (item) {
      if (cat && item.category !== cat) return false;
      var label = questionStatus(item);
      if (status === "waiting" && label !== "답변 대기") return false;
      if (status === "answered" && label !== "답변 있음") return false;
      if (status === "accepted" && label !== "채택 완료") return false;
      if (!q) return true;
      var hay = [item.title, item.content, item.category].concat(item.tags || []).join(" ").toLowerCase();
      return hay.indexOf(q.toLowerCase()) !== -1;
    });
    rows.sort(function (a, b) {
      if (sort === "answers") return publicAnswers(b.questionId).length - publicAnswers(a.questionId).length;
      var order = String(a.createdAt).localeCompare(String(b.createdAt));
      return sort === "old" ? order : -order;
    });
    var cats = "<a href=\"" + qaQuery(params, { cat: "" }) + "\"" + (cat ? "" : " aria-current=\"page\"") + ">전체</a>" +
      QA_CATEGORIES.map(function (name) {
        return "<a href=\"" + qaQuery(params, { cat: name }) + "\"" + (cat === name ? " aria-current=\"page\"" : "") + ">" + esc(name) + "</a>";
      }).join("");
    var states = [["", "전체 질문"], ["waiting", "답변 대기"], ["answered", "답변 있음"], ["accepted", "채택 완료"]];
    var stateLinks = states.map(function (item) {
      return "<a href=\"" + qaQuery(params, { status: item[0] }) + "\"" + (status === item[0] ? " aria-current=\"page\"" : "") + ">" + item[1] + "</a>";
    }).join("");
    var notice = qaUi.notice ? "<p class=\"studio-notice\" role=\"status\">" + esc(qaUi.notice) + "</p>" : "";
    qaUi.notice = "";
    var list = rows.length
      ? rows.map(function (item) {
        var tags = (item.tags || []).map(function (tag) { return "<li>#" + esc(tag) + "</li>"; }).join("");
        return "<article class=\"qa-row\"><div><a class=\"qa-title\" href=\"#/qa/q/" + esc(item.questionId) + "\">" + esc(item.title) + "</a>" +
          "<p class=\"exp-meta\">" + esc(item.category) + " · " + esc(userLabel(item.authorId)) + " · " + esc(formatDate(item.createdAt)) +
          " · 답변 " + publicAnswers(item.questionId).length + " · " + esc(questionStatus(item)) + "</p>" +
          (tags ? "<ul class=\"tags\">" + tags + "</ul>" : "") + "</div></article>";
      }).join("")
      : "<div class=\"archive-empty\"><img src=\"assets/pip-rest.png\" alt=\"\"><p>" + (q || cat || status ? "해당하는 질문이 없습니다." : "아직 등록된 질문이 없습니다.") +
        "</p></div>";
    return "<div class=\"qa-hero\"><div><h1 class=\"script qa-title-en\" lang=\"en\">Ask together, grow together.</h1>" +
      "<p class=\"archive-ko\">함께 묻고, 함께 성장해요.</p><p class=\"lede\">궁금한 점을 남기고 서로의 경험과 지식을 나눠보세요.</p></div>" +
      "<img src=\"assets/pip-stand.png\" alt=\"함께 질문을 기다리는 PIP\"></div>" + notice +
      "<form id=\"qa-search\" class=\"archive-tools\">" +
      "<label>검색<input id=\"qa-q\" type=\"search\" value=\"" + esc(q) + "\" placeholder=\"질문, 태그\" autocomplete=\"off\"></label>" +
      "<label>정렬<select id=\"qa-sort\"><option value=\"new\"" + (sort === "new" ? " selected" : "") + ">최신순</option>" +
      "<option value=\"old\"" + (sort === "old" ? " selected" : "") + ">오래된순</option>" +
      "<option value=\"answers\"" + (sort === "answers" ? " selected" : "") + ">답변 많은순</option></select></label>" +
      "<button class=\"btn btn-yellow\" type=\"submit\">검색</button>" +
      "<a class=\"btn btn-blue\" href=\"#/qa/new\">+ 질문하기</a></form>" +
      "<div class=\"archive-phases\">" + cats + "</div><div class=\"archive-phases\">" + stateLinks + "</div>" +
      "<div class=\"qa-board\">" + list + "</div>";
  }

  function qaFormHtml(route) {
    var editing = route.path === "/qa/edit" ? findQuestion(route.params.get("id") || "") : null;
    if (route.path === "/qa/edit" && (!editing || editing.authorId !== currentUser().authorId)) {
      return "<div class=\"paper-doc\"><h1>이 질문은 수정할 수 없습니다.</h1><p>질문을 작성한 학생만 고칠 수 있습니다.</p></div>";
    }
    var prefill = editing ? "" : (route.params.get("text") || "");
    var title = editing ? editing.title : prefill;
    var content = editing ? editing.content : prefill;
    var category = editing ? editing.category : QA_CATEGORIES[0];
    var tags = editing ? (editing.tags || []).join(", ") : "";
    var link = editing && editing.links && editing.links[0] ? editing.links[0] : null;
    var files = editing ? existingFilesHtml(editing.attachments) : "";
    var publishLabel = editing && editing.publicationStatus === "published" ? "수정 저장 →" : "질문 등록하기 →";
    var draftBtn = !editing || editing.publicationStatus === "draft"
      ? "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"draft\">임시저장</button>" : "";
    return "<a class=\"back-link\" href=\"#/qa\">← Q&A</a><div class=\"qa-hero\"><div><h1 class=\"script qa-title-en\" lang=\"en\">What are you curious about?</h1>" +
      "<p>궁금한 내용을 자유롭게 질문해 보세요.</p></div><img src=\"assets/pip-stand.png\" alt=\"\"></div>" +
      "<form id=\"qa-form\" class=\"flow-card\" data-id=\"" + esc(editing ? editing.questionId : "") + "\" novalidate>" +
      "<p id=\"qa-alert\" class=\"form-alert\" role=\"alert\" hidden></p>" +
      (prefill ? "<p class=\"studio-notice\">불러온 질문입니다. 내용을 확인한 뒤 등록해 주세요. 자동으로 게시되지 않습니다.</p>" : "") +
      "<p>등록한 질문은 학과 구성원에게 공개됩니다. 개인정보가 포함되지 않도록 확인해 주세요.</p>" +
      "<div class=\"form-grid\"><label class=\"span-2\"><span>질문 제목 <span class=\"req\">필수</span></span><input name=\"title\" maxlength=\"120\" value=\"" + esc(title) + "\"></label>" +
      "<label>카테고리 <span class=\"req\">필수</span><select name=\"category\">" + QA_CATEGORIES.map(function (name) {
        return "<option" + (name === category ? " selected" : "") + ">" + esc(name) + "</option>";
      }).join("") + "</select></label>" +
      "<label class=\"span-2\"><span>질문 내용 <span class=\"req\">필수</span></span><textarea name=\"content\" maxlength=\"4000\">" + esc(content) + "</textarea></label>" +
      "<label class=\"span-2\">관련 태그<input name=\"tags\" maxlength=\"120\" value=\"" + esc(tags) + "\" placeholder=\"쉼표로 구분\"></label>" +
      "<label class=\"span-2\">참고 링크<input name=\"link\" type=\"url\" maxlength=\"300\" value=\"" + esc(link ? link.url : "") + "\" placeholder=\"https://\"></label></div>" +
      "<div data-link-share hidden><label class=\"check\"><input type=\"checkbox\" name=\"linkShared\"" + (link && link.shared ? " checked" : "") + "><span>참고 링크 공개</span></label></div>" +
      "<div data-link-rights hidden><label class=\"check\"><input type=\"checkbox\" name=\"linkRights\"" + (link && link.rightsConfirmed ? " checked" : "") + "><span>링크의 개인정보 및 저작권을 확인했습니다.</span></label></div>" +
      files +
      filePickHtml("files") +
      "<div data-file-share hidden><label class=\"check\"><input type=\"checkbox\" name=\"fileShared\"><span>첨부파일 공개</span></label></div>" +
      "<div data-file-rights hidden><label class=\"check\"><input type=\"checkbox\" name=\"fileRights\"><span>첨부파일의 개인정보 및 저작권을 확인했습니다.</span></label></div>" +
      "<section class=\"qa-settings\"><h2>공개 설정</h2>" +
      "<label class=\"check\"><input type=\"checkbox\" name=\"publicationConsent\"" + (editing && editing.publicationConsent ? " checked" : "") + "><span>학과 구성원에게 질문을 공개하는 것에 동의합니다.</span></label>" +
      "<label class=\"check\"><input type=\"checkbox\" name=\"knowledgeReuseConsent\"" + (editing && editing.knowledgeReuseConsent ? " checked" : "") + "><span>검토를 거쳐 지식자료로 활용하는 것에 동의합니다.</span></label>" +
      "<p class=\"field-hint\">지식자료 활용에 동의하지 않아도 질문을 등록할 수 있어요.</p></section>" +
      "<div class=\"archive-actions\"><a class=\"btn btn-line\" href=\"#/qa\">취소</a>" + draftBtn +
      "<button type=\"button\" class=\"btn btn-blue\" data-qa-action=\"publish\" disabled>" + publishLabel + "</button></div></form>";
  }

  function filePickHtml(name) {
    return "<div class=\"file-pick\"><span class=\"file-pick-icon\" aria-hidden=\"true\">↑</span><span><strong>파일 선택하기</strong><br><span class=\"field-hint\">파일당 최대 8MB</span></span>" +
      "<input name=\"" + name + "\" type=\"file\" multiple></div><ul class=\"file-list\" data-file-list></ul>";
  }

  function existingFilesHtml(files) {
    return (files || []).map(function (file) {
      var stored = file.stored === true;
      var share = stored
        ? "<label class=\"check\"><input type=\"checkbox\" data-existing-share value=\"" + esc(file.fileId) + "\"" + (file.shared ? " checked" : "") + "><span>첨부파일 공개</span></label>" +
          "<div data-existing-rights-wrap=\"" + esc(file.fileId) + "\"" + (file.shared ? "" : " hidden") + "><label class=\"check\"><input type=\"checkbox\" data-existing-rights value=\"" + esc(file.fileId) + "\"" + (file.rightsConfirmed ? " checked" : "") + "><span>첨부파일의 개인정보 및 저작권을 확인했습니다.</span></label></div>"
        : "<p class=\"field-hint\">보관되지 않아 공개할 수 없습니다.</p>";
      return "<div class=\"file-chosen\" data-existing=\"" + esc(file.fileId) + "\"><span>" + esc(file.name) + " · " + (stored ? fileSizeText(file.size) : "보관되지 않음") + "</span>" +
        "<button type=\"button\" class=\"btn btn-line\" data-remove-existing=\"" + esc(file.fileId) + "\">제거</button>" +
        "<input type=\"checkbox\" data-remove-file value=\"" + esc(file.fileId) + "\" hidden>" + share + "</div>";
    }).join("");
  }

  function validLink(value) {
    return /^https?:\/\//i.test(String(value || "").trim());
  }

  function syncQaConditional(form) {
    if (!form) return;
    var linkBox = form.querySelector("[data-link-share]");
    var rightsBox = form.querySelector("[data-link-rights]");
    var linkValue = form.elements.link ? form.elements.link.value.trim() : "";
    var linkOk = validLink(linkValue);
    if (linkBox) linkBox.hidden = !linkOk;
    if (!linkOk && form.elements.linkShared) {
      form.elements.linkShared.checked = false;
      if (form.elements.linkRights) form.elements.linkRights.checked = false;
    }
    if (rightsBox) rightsBox.hidden = !(linkOk && form.elements.linkShared && form.elements.linkShared.checked);
    if (rightsBox && rightsBox.hidden && form.elements.linkRights) form.elements.linkRights.checked = false;
    var fileInput = form.elements.files;
    var shareable = false;
    var list = form.querySelector("[data-file-list]");
    if (fileInput && list) {
      var picked = Array.from(fileInput.files || []);
      shareable = picked.some(function (file) { return file.size <= FILE_LIMIT; });
      list.innerHTML = picked.map(function (file) {
        var note = file.size > FILE_LIMIT ? " · 8MB를 넘어 보관할 수 없습니다" : " · " + fileSizeText(file.size);
        return "<li>" + esc(file.name) + note + "</li>";
      }).join("") + (picked.length ? "<li><button type=\"button\" class=\"btn btn-line\" data-clear-files>제거</button></li>" : "");
    }
    var fileShare = form.querySelector("[data-file-share]");
    var fileRights = form.querySelector("[data-file-rights]");
    if (fileShare) fileShare.hidden = !shareable;
    if (!shareable && form.elements.fileShared) {
      form.elements.fileShared.checked = false;
      if (form.elements.fileRights) form.elements.fileRights.checked = false;
    }
    if (fileRights) fileRights.hidden = !(shareable && form.elements.fileShared && form.elements.fileShared.checked);
    if (fileRights && fileRights.hidden && form.elements.fileRights) form.elements.fileRights.checked = false;
    form.querySelectorAll("[data-existing-share]").forEach(function (box) {
      var wrap = form.querySelector("[data-existing-rights-wrap=\"" + box.value + "\"]");
      if (!wrap) return;
      wrap.hidden = !box.checked;
      if (!box.checked) {
        var rights = wrap.querySelector("[data-existing-rights]");
        if (rights) rights.checked = false;
      }
    });
    var publish = form.querySelector("[data-qa-action=publish]");
    if (publish && form.elements.title && form.elements.publicationConsent) {
      publish.disabled = !(form.elements.title.value.trim() && form.elements.content.value.trim() && form.elements.publicationConsent.checked);
    }
    var answerBtn = form.querySelector("[data-qa-action=answer]");
    if (answerBtn && form.elements.content && !form.elements.publicationConsent) {
      answerBtn.disabled = !form.elements.content.value.trim();
    }
  }

  function relatedCardsHtml(ids) {
    var cards = (ids || []).map(findRecord).filter(function (record) { return record && isLibraryVisible(record) && canView(record, currentUser()); });
    if (!cards.length) return "";
    return "<ul class=\"plain-list\">" + cards.map(function (record) {
      return "<li><a href=\"#/card/" + esc(record.recordId) + "\">" + esc(record.title) + "</a></li>";
    }).join("") + "</ul>";
  }

  function qaDetailHtml(id) {
    var question = findQuestion(id);
    var user = currentUser();
    if (!questionVisible(question, user)) {
      return "<a class=\"back-link\" href=\"#/qa\">← Q&A</a><div class=\"paper-doc\"><h1>이 질문은 열려 있지 않습니다.</h1><p>임시저장이거나 게시가 중단된 질문입니다.</p></div>";
    }
    var owner = question.authorId === user.authorId;
    var answers = state.answers.filter(function (item) {
      return item.questionId === question.questionId && (item.publicationStatus === "published" || item.authorId === user.authorId);
    });
    answers.sort(function (a, b) {
      if (a.answerId === question.acceptedAnswerId) return -1;
      if (b.answerId === question.acceptedAnswerId) return 1;
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    var notice = qaUi.notice ? "<p class=\"studio-notice\" role=\"status\">" + esc(qaUi.notice) + "</p>" : "";
    qaUi.notice = "";
    var answerHtml = answers.map(function (answer) {
      if (answer.publicationStatus !== "published" && answer.authorId !== user.authorId) return "";
      var accepted = question.acceptedAnswerId === answer.answerId && answer.publicationStatus === "published";
      var mine = answer.authorId === user.authorId;
      var comments = state.comments.filter(function (item) {
        return item.answerId === answer.answerId && item.publicationStatus !== "withdrawn";
      });
      var commentHtml = comments.map(function (comment) {
        var editing = qaUi.editComment === comment.commentId && comment.authorId === user.authorId;
        var body = editing
          ? "<textarea name=\"commentEdit\" maxlength=\"1000\">" + esc(comment.content) + "</textarea><button type=\"button\" class=\"btn btn-line\" data-qa-action=\"save-comment\" data-id=\"" + esc(comment.commentId) + "\">댓글 저장</button>"
          : "<p>" + esc(comment.content) + "</p>";
        var edit = comment.authorId === user.authorId && !editing
          ? "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"edit-comment\" data-id=\"" + esc(comment.commentId) + "\">댓글 수정</button>" : "";
        return "<article class=\"qa-comment\"><p class=\"exp-meta\">" + esc(userLabel(comment.authorId)) + " · " + esc(formatDate(comment.createdAt)) + "</p>" + body + edit + "</article>";
      }).join("");
      var tools = "";
      if (owner && answer.publicationStatus === "published") {
        tools += accepted
          ? "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"unaccept\" data-id=\"" + esc(answer.answerId) + "\">채택 취소</button>"
          : "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"accept\" data-id=\"" + esc(answer.answerId) + "\">답변 채택</button>";
      }
      if (mine && answer.publicationStatus === "published") {
        tools += "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"edit-answer\" data-id=\"" + esc(answer.answerId) + "\">답변 수정</button>";
        tools += "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"delete-answer\" data-id=\"" + esc(answer.answerId) + "\">답변 삭제</button>";
        if (answer.knowledgeReuseConsent) tools += "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"drop-consent\" data-id=\"" + esc(answer.answerId) + "\">활용 동의 철회</button>";
        else tools += "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"give-consent\" data-id=\"" + esc(answer.answerId) + "\">지식자료 활용에 동의</button>";
        if (answer.knowledgeReuseConsent && answer.verificationStatus === "none") {
          tools += "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"request-review\" data-id=\"" + esc(answer.answerId) + "\">지식 검토 요청</button>";
        }
      }
      var editor = qaUi.editAnswer === answer.answerId && mine ? answerEditorHtml(answer) : "";
      var badge = accepted ? "<p class=\"qa-badge\">채택된 답변 · 질문 작성자가 골랐습니다. 관리자 검토와는 별개입니다.</p>" : "";
      var verified = answer.verificationStatus === "verified"
        ? "<p class=\"qa-badge\">지식 검토 완료 · 지식자료 등록 후보입니다. 공식 안내자료가 아닙니다.</p>"
        : "<p class=\"exp-meta\">일반 학생 답변 · " + esc(verifyLabel(answer)) + "</p>";
      return "<article class=\"qa-answer" + (accepted ? " is-accepted" : "") + "\">" + badge + verified +
        "<p class=\"exp-meta\">" + esc(userLabel(answer.authorId)) + " · " + esc(formatDate(answer.createdAt)) + "</p>" +
        "<p>" + esc(answer.content) + "</p>" + linkHtml(answer.links, mine) + fileHtml(answer.attachments, mine, answer.answerId) +
        relatedCardsHtml(answer.relatedRecordIds) + "<div class=\"archive-actions\">" + tools + "</div>" + editor +
        "<div class=\"qa-comments\">" + commentHtml +
        "<form class=\"qa-comment-form\"><label>댓글<textarea name=\"comment\" maxlength=\"1000\"></textarea></label>" +
        "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"comment\" data-id=\"" + esc(answer.answerId) + "\">댓글 등록</button></form></div></article>";
    }).join("");
    var ownerTools = owner ? "<div class=\"archive-actions\"><a class=\"btn btn-line\" href=\"#/qa/edit?id=" + esc(question.questionId) + "\">질문 수정</a>" +
      "<button type=\"button\" class=\"btn btn-line\" data-qa-action=\"delete-question\" data-id=\"" + esc(question.questionId) + "\">" +
      (question.publicationStatus === "draft" ? "질문 삭제" : "게시 중단") + "</button></div>" : "";
    var records = publicRecords();
    var recordChoices = records.length ? records.map(function (record) {
      return "<label class=\"check\"><input type=\"checkbox\" name=\"record\" value=\"" + esc(record.recordId) + "\"> " + esc(record.title) + "</label>";
    }).join("") : "<p class=\"exp-meta\">연결할 수 있는 학과 공개 카드가 없습니다.</p>";
    var reply = question.publicationStatus === "published" ? "<form id=\"qa-answer-form\" class=\"flow-card\"><h2>답변 남기기</h2>" +
      "<p id=\"qa-answer-alert\" class=\"form-alert\" role=\"alert\" hidden></p>" +
      "<label>답변 내용 <span class=\"req\">필수</span><textarea name=\"content\" maxlength=\"4000\"></textarea></label>" +
      "<label>참고 링크<input name=\"link\" type=\"url\" maxlength=\"300\" placeholder=\"https://\"></label>" +
      "<div data-link-share hidden><label class=\"check\"><input type=\"checkbox\" name=\"linkShared\"><span>참고 링크 공개</span></label></div>" +
      "<div data-link-rights hidden><label class=\"check\"><input type=\"checkbox\" name=\"linkRights\"><span>링크의 개인정보 및 저작권을 확인했습니다.</span></label></div>" +
      filePickHtml("files") +
      "<div data-file-share hidden><label class=\"check\"><input type=\"checkbox\" name=\"fileShared\"><span>첨부파일 공개</span></label></div>" +
      "<div data-file-rights hidden><label class=\"check\"><input type=\"checkbox\" name=\"fileRights\"><span>첨부파일의 개인정보 및 저작권을 확인했습니다.</span></label></div>" +
      "<fieldset><legend>관련 경험카드</legend>" + recordChoices + "</fieldset>" +
      "<section class=\"qa-settings\"><h2>활용 설정</h2>" +
      "<label class=\"check\"><input type=\"checkbox\" name=\"knowledgeReuseConsent\"><span>검토를 거쳐 지식자료로 활용하는 것에 동의합니다.</span></label>" +
      "<p class=\"field-hint\">지식자료 활용에 동의하지 않아도 답변을 등록할 수 있어요.</p></section>" +
      "<button type=\"button\" class=\"btn btn-blue\" data-qa-action=\"answer\" disabled>답변 등록</button></form>" : "";
    return "<a class=\"back-link\" href=\"#/qa\">← Q&A</a>" + notice + "<article class=\"paper-doc\">" +
      "<p class=\"kicker\">" + esc(question.questionId) + " · " + esc(questionStatus(question)) + "</p><h1>" + esc(question.title) + "</h1>" +
      "<p class=\"exp-meta\">" + esc(question.category) + " · " + esc(userLabel(question.authorId)) + " · 작성 " + esc(formatDate(question.createdAt)) +
      " · 수정 " + esc(formatDate(question.updatedAt)) + "</p><p>" + esc(question.content) + "</p>" +
      ((question.tags || []).length ? "<ul class=\"tags\">" + question.tags.map(function (tag) { return "<li>#" + esc(tag) + "</li>"; }).join("") + "</ul>" : "") +
      linkHtml(question.links, owner) + fileHtml(question.attachments, owner, question.questionId) + ownerTools + "</article>" +
      "<h2 class=\"related-title\">답변 " + publicAnswers(question.questionId).length + "</h2>" + answerHtml + reply;
  }

  function answerEditorHtml(answer) {
    return "<form class=\"qa-comment-form\" data-answer=\"" + esc(answer.answerId) + "\"><label>답변 수정<textarea name=\"content\" maxlength=\"4000\">" + esc(answer.content) + "</textarea></label>" +
      "<button type=\"button\" class=\"btn btn-yellow\" data-qa-action=\"update-answer\" data-id=\"" + esc(answer.answerId) + "\">수정 저장</button></form>";
  }

  function qaAlert(id, text) {
    var box = document.getElementById(id);
    if (!box) return;
    box.hidden = !text;
    box.textContent = text || "";
  }

  function readLink(url, shared, rights) {
    if (!url) return [];
    return [{ url: url, shared: shared === true, rightsConfirmed: rights === true }];
  }

  function saveQuestion(mode) {
    if (qaUi.busy) return;
    var form = document.getElementById("qa-form");
    if (!form) return;
    var title = form.elements.title.value.trim();
    var content = form.elements.content.value.trim();
    var category = form.elements.category.value;
    var link = form.elements.link.value.trim();
    var linkShared = form.elements.linkShared.checked;
    var linkRights = form.elements.linkRights.checked;
    var fileShared = form.elements.fileShared.checked;
    var fileRights = form.elements.fileRights.checked;
    var messages = [];
    if (mode === "publish" && (!title || !content)) messages.push("질문 제목과 내용을 입력해 주세요.");
    if (mode === "draft" && !title && !content) messages.push("임시저장할 제목이나 내용을 입력해 주세요.");
    if (mode === "publish" && !form.elements.publicationConsent.checked) messages.push("질문 공개 확인이 필요합니다.");
    if (link && !/^https?:\/\//i.test(link)) messages.push("참고 링크는 http 또는 https 주소만 남길 수 있습니다.");
    if ((linkShared && !linkRights) || (fileShared && !fileRights)) messages.push("공개하려면 개인정보와 저작권 확인이 필요합니다.");
    if (messages.length) {
      qaAlert("qa-alert", messages.join(" "));
      return;
    }
    var existing = form.getAttribute("data-id") ? findQuestion(form.getAttribute("data-id")) : null;
    if (existing && existing.authorId !== currentUser().authorId) return;
    if (state.questionsMode !== "ok") {
      qaAlert("qa-alert", "저장소를 사용할 수 없어 질문을 남기지 않았습니다.");
      return;
    }
    qaUi.busy = true;
    var questionId = existing ? existing.questionId : nextSerial(state.questions, "questionId", "Q");
    var incoming = Array.from(form.elements.files.files || []);
    Promise.all(incoming.map(function (file) { return storeQaFile(questionId, file); })).then(function (added) {
      if (fileShared && added.some(function (file) { return !file.stored; })) {
        added.forEach(function (file) { if (file.stored) deleteQaFile(questionId, file.fileId); });
        qaUi.busy = false;
        qaAlert("qa-alert", "보관하지 못한 파일은 공개할 수 없습니다.");
        return;
      }
      added.forEach(function (file) {
        file.shared = !!(file.stored && fileShared && fileRights);
        file.rightsConfirmed = file.shared;
      });
      var removed = Array.from(form.querySelectorAll("[data-remove-file]:checked")).map(function (box) { return box.value; });
      var kept = existing ? (existing.attachments || []).filter(function (file) { return removed.indexOf(file.fileId) === -1; }) : [];
      kept.forEach(function (file) {
        var shareBox = form.querySelector("[data-existing-share][value=\"" + file.fileId + "\"]");
        var rightsBox = form.querySelector("[data-existing-rights][value=\"" + file.fileId + "\"]");
        if (!file.stored) {
          file.shared = false;
          file.rightsConfirmed = false;
        } else if (shareBox) {
          file.shared = shareBox.checked === true && rightsBox && rightsBox.checked === true;
          file.rightsConfirmed = file.shared;
        }
      });
      if (kept.some(function (file) { return form.querySelector("[data-existing-share][value=\"" + file.fileId + "\"]") && form.querySelector("[data-existing-share][value=\"" + file.fileId + "\"]").checked && !(form.querySelector("[data-existing-rights][value=\"" + file.fileId + "\"]") && form.querySelector("[data-existing-rights][value=\"" + file.fileId + "\"]").checked); })) {
        qaUi.busy = false;
        qaAlert("qa-alert", "공개하려면 개인정보와 저작권 확인이 필요합니다.");
        return;
      }
      var now = new Date().toISOString();
      var nextStatus = existing && existing.publicationStatus === "withdrawn"
        ? "withdrawn"
        : (mode === "draft" ? "draft" : "published");
      var record = existing || {
        questionId: questionId,
        authorId: currentUser().authorId,
        createdAt: now
      };
      var before = existing ? cloneRecord(existing) : null;
      var changed = !before || before.title !== title || before.content !== content || before.category !== category ||
        JSON.stringify(before.tags || []) !== JSON.stringify(form.elements.tags.value.split(",").map(function (tag) { return tag.trim(); }).filter(Boolean));
      record.title = title || "제목 없음";
      record.category = QA_CATEGORIES.indexOf(category) === -1 ? "기타" : category;
      record.content = content;
      record.tags = form.elements.tags.value.split(",").map(function (tag) { return tag.trim(); }).filter(Boolean).slice(0, 8);
      record.links = readLink(link, linkShared, linkRights);
      record.attachments = kept.concat(added);
      record.publicationStatus = nextStatus;
      record.publicationConsent = form.elements.publicationConsent.checked === true;
      var reuse = form.elements.knowledgeReuseConsent.checked === true;
      var answerSnaps = state.answers.filter(function (item) { return item.questionId === questionId; }).map(cloneRecord);
      if (before && before.knowledgeReuseConsent === true && !reuse) {
        publicAnswers(record.questionId).forEach(clearReview);
      }
      record.knowledgeReuseConsent = reuse;
      record.acceptedAnswerId = record.acceptedAnswerId || "";
      record.updatedAt = now;
      if (!existing) state.questions.push(record);
      if (changed) publicAnswers(record.questionId).forEach(clearReview);
      var holdQuestion = (changed || (before && before.knowledgeReuseConsent === true && !reuse) || nextStatus === "withdrawn");
      if (!persistNamed("questionsMode", KEYS.questions, state.questions) || !persistNamed("answersMode", KEYS.answers, state.answers) || (holdQuestion && !holdLinkedKnowledge(function (item) { return item.sourceQuestionId === questionId; }).ok)) {
        if (!existing) state.questions.pop();
        else restoreRecord(existing, before);
        answerSnaps.forEach(function (snap) {
          var live = findAnswer(snap.answerId);
          if (live) restoreRecord(live, snap);
        });
        persistNamed("questionsMode", KEYS.questions, state.questions);
        persistNamed("answersMode", KEYS.answers, state.answers);
        qaAlert("qa-alert", "저장하지 못했습니다. 질문은 등록되지 않았습니다.");
        qaUi.busy = false;
        return;
      }
      removed.forEach(function (fileId) { deleteQaFile(questionId, fileId); });
      qaUi.busy = false;
      if (nextStatus === "draft") qaUi.notice = "임시저장했습니다. 질문 목록에는 나오지 않습니다.";
      else qaUi.notice = "질문을 등록했습니다.";
      location.hash = nextStatus === "draft" ? "#/qa" : "#/qa/q/" + questionId;
    }).catch(function () {
      qaUi.busy = false;
      qaAlert("qa-alert", "파일을 확인하는 중 문제가 생겨 저장하지 않았습니다.");
    });
  }

  function saveAnswer() {
    if (qaUi.busy) return;
    var form = document.getElementById("qa-answer-form");
    var questionId = (location.hash || "").split("/qa/q/")[1];
    questionId = questionId ? decodeURIComponent(questionId.split("?")[0]) : "";
    var question = findQuestion(questionId);
    if (!form || !question || question.publicationStatus !== "published") return;
    var content = form.elements.content.value.trim();
    var link = form.elements.link.value.trim();
    if (!content) {
      qaAlert("qa-answer-alert", "답변 내용을 입력해 주세요.");
      return;
    }
    if (link && !/^https?:\/\//i.test(link)) {
      qaAlert("qa-answer-alert", "참고 링크는 http 또는 https 주소만 남길 수 있습니다.");
      return;
    }
    if ((form.elements.linkShared.checked && !form.elements.linkRights.checked) || (form.elements.fileShared.checked && !form.elements.fileRights.checked)) {
      qaAlert("qa-answer-alert", "공개하려면 개인정보와 저작권 확인이 필요합니다.");
      return;
    }
    if (state.answersMode !== "ok") {
      qaAlert("qa-answer-alert", "저장소를 사용할 수 없어 답변을 남기지 않았습니다.");
      return;
    }
    var related = Array.from(form.querySelectorAll("input[name=record]:checked")).map(function (box) { return box.value; }).filter(function (id) {
      var record = findRecord(id);
      return record && isLibraryVisible(record);
    });
    qaUi.busy = true;
    var answerId = nextSerial(state.answers, "answerId", "AN");
    var files = Array.from(form.elements.files.files || []);
    Promise.all(files.map(function (file) { return storeQaFile(answerId, file); })).then(function (added) {
      if (form.elements.fileShared.checked && added.some(function (file) { return !file.stored; })) {
        added.forEach(function (file) { if (file.stored) deleteQaFile(answerId, file.fileId); });
        qaUi.busy = false;
        qaAlert("qa-answer-alert", "보관하지 못한 파일은 공개할 수 없습니다.");
        return;
      }
      added.forEach(function (file) {
        file.shared = !!(file.stored && form.elements.fileShared.checked && form.elements.fileRights.checked);
        file.rightsConfirmed = file.shared;
      });
      var now = new Date().toISOString();
      state.answers.push({
        answerId: answerId,
        questionId: question.questionId,
        authorId: currentUser().authorId,
        content: content,
        links: readLink(link, form.elements.linkShared.checked, form.elements.linkRights.checked),
        attachments: added,
        relatedRecordIds: related,
        publicationStatus: "published",
        knowledgeReuseConsent: form.elements.knowledgeReuseConsent.checked === true,
        verificationStatus: "none",
        reviewedBy: "",
        reviewedAt: "",
        reviewComment: "",
        createdAt: now,
        updatedAt: now
      });
      if (!persistNamed("answersMode", KEYS.answers, state.answers)) {
        state.answers.pop();
        qaAlert("qa-answer-alert", "저장하지 못했습니다. 답변은 등록되지 않았습니다.");
        qaUi.busy = false;
        return;
      }
      qaUi.busy = false;
      qaUi.notice = "답변을 등록했습니다.";
      render();
    }).catch(function () {
      qaUi.busy = false;
      qaAlert("qa-answer-alert", "파일을 확인하는 중 문제가 생겨 저장하지 않았습니다.");
    });
  }

  function updateAnswer(id) {
    var answer = findAnswer(id);
    if (!answer || answer.authorId !== currentUser().authorId) return;
    var form = document.querySelector("form[data-answer=\"" + id + "\"]");
    if (!form) return;
    var content = form.elements.content.value.trim();
    if (!content) return;
    if (state.answersMode !== "ok") return;
    var before = cloneRecord(answer);
    var question = findQuestion(answer.questionId);
    var qBefore = question ? cloneRecord(question) : null;
    var changed = before.content !== content;
    answer.content = content;
    answer.updatedAt = new Date().toISOString();
    if (changed) {
      clearReview(answer);
      if (question && question.acceptedAnswerId === answer.answerId) question.acceptedAnswerId = "";
    }
    if (!persistNamed("answersMode", KEYS.answers, state.answers) || !persistNamed("questionsMode", KEYS.questions, state.questions)) {
      restoreRecord(answer, before);
      if (qBefore) restoreRecord(question, qBefore);
      persistNamed("answersMode", KEYS.answers, state.answers);
      persistNamed("questionsMode", KEYS.questions, state.questions);
      qaUi.notice = "저장하지 못했습니다. 답변은 바뀌지 않았습니다.";
      render();
      return;
    }
    if (changed && !holdLinkedKnowledge(function (item) { return item.sourceAnswerId === answer.answerId; }).ok) {
      restoreRecord(answer, before);
      if (qBefore) restoreRecord(question, qBefore);
      persistNamed("answersMode", KEYS.answers, state.answers);
      persistNamed("questionsMode", KEYS.questions, state.questions);
      qaUi.notice = "저장하지 못했습니다. 답변은 바뀌지 않았습니다.";
      render();
      return;
    }
    qaUi.editAnswer = "";
    qaUi.notice = changed ? "답변을 수정했습니다. 채택과 검토 상태를 해제했습니다." : "답변을 저장했습니다.";
    render();
  }

  function saveComment(answerId, commentId) {
    var answer = findAnswer(answerId);
    var question = answer ? findQuestion(answer.questionId) : null;
    if (!answer || !question || question.publicationStatus !== "published" || answer.publicationStatus !== "published") return;
    if (state.commentsMode !== "ok") return;
    var now = new Date().toISOString();
    var created = null;
    var beforeComment = null;
    if (commentId) {
      var comment = state.comments.filter(function (item) { return item.commentId === commentId; })[0];
      var box = document.querySelector("textarea[name=commentEdit]");
      if (!comment || comment.authorId !== currentUser().authorId || !box) return;
      var text = box.value.trim();
      if (!text) return;
      beforeComment = cloneRecord(comment);
      comment.content = text;
      comment.updatedAt = now;
    } else {
      var field = document.querySelector("[data-qa-action=comment][data-id=\"" + answerId + "\"]");
      var form = field ? field.closest("form") : null;
      var value = form ? form.elements.comment.value.trim() : "";
      if (!value) return;
      created = {
        commentId: nextSerial(state.comments, "commentId", "CM"),
        answerId: answerId,
        authorId: currentUser().authorId,
        content: value,
        publicationStatus: "published",
        createdAt: now,
        updatedAt: now
      };
      state.comments.push(created);
    }
    if (!persistNamed("commentsMode", KEYS.comments, state.comments)) {
      if (created) state.comments.pop();
      else if (beforeComment) restoreRecord(comment, beforeComment);
      qaUi.notice = "저장하지 못했습니다. 댓글은 등록되지 않았습니다.";
      render();
      return;
    }
    qaUi.editComment = "";
    qaUi.notice = commentId ? "댓글을 수정했습니다." : "댓글을 등록했습니다.";
    render();
  }

  function setAcceptance(answerId, on) {
    var answer = findAnswer(answerId);
    var question = answer ? findQuestion(answer.questionId) : null;
    if (!answer || !question || question.authorId !== currentUser().authorId || answer.publicationStatus !== "published") return;
    var before = cloneRecord(question);
    question.acceptedAnswerId = on ? answer.answerId : "";
    question.updatedAt = new Date().toISOString();
    if (!persistNamed("questionsMode", KEYS.questions, state.questions)) {
      restoreRecord(question, before);
      qaUi.notice = "저장하지 못했습니다. 채택은 바뀌지 않았습니다.";
    } else {
      qaUi.notice = on ? "답변을 채택했습니다. 지식 검토와는 별개입니다." : "채택을 취소했습니다.";
    }
    render();
  }

  function setAnswerConsent(id, on) {
    var answer = findAnswer(id);
    if (!answer || answer.authorId !== currentUser().authorId) return;
    var before = cloneRecord(answer);
    answer.knowledgeReuseConsent = on === true;
    if (!on) clearReview(answer);
    answer.updatedAt = new Date().toISOString();
    if (!persistNamed("answersMode", KEYS.answers, state.answers) || (!on && !holdLinkedKnowledge(function (item) { return item.sourceAnswerId === id; }).ok)) {
      restoreRecord(answer, before);
      persistNamed("answersMode", KEYS.answers, state.answers);
      qaUi.notice = "저장하지 못했습니다. 동의 상태는 바뀌지 않았습니다.";
    } else {
      qaUi.notice = on ? "지식자료 활용에 동의했습니다. 질문 작성자의 동의와 관리자 검토가 따로 필요합니다." : "활용 동의를 철회했습니다. 검토 완료 상태를 해제했습니다.";
    }
    render();
  }

  function requestAnswerReview(id) {
    var answer = findAnswer(id);
    if (!answer || answer.authorId !== currentUser().authorId) return;
    if (answer.knowledgeReuseConsent !== true) {
      qaUi.notice = "지식자료 활용 동의 후에 검토를 요청할 수 있습니다.";
      render();
      return;
    }
    var before = cloneRecord(answer);
    answer.verificationStatus = "pending";
    answer.updatedAt = new Date().toISOString();
    if (!persistNamed("answersMode", KEYS.answers, state.answers)) {
      restoreRecord(answer, before);
      qaUi.notice = "저장하지 못했습니다. 검토 요청은 등록되지 않았습니다.";
    } else {
      qaUi.notice = "지식 검토를 요청했습니다. 검토 완료는 관리자 확인 후입니다.";
    }
    render();
  }

  function removeQuestion(id) {
    var question = findQuestion(id);
    if (!question || question.authorId !== currentUser().authorId) return;
    var reviewed = state.answers.some(function (item) {
      return item.questionId === id && (item.reviewedBy || item.verificationStatus === "verified" || item.verificationStatus === "returned");
    });
    var stop = question.publicationStatus !== "draft" || reviewed;
    if (!window.confirm(stop ? "질문을 게시 중단할까요? 목록과 검색에서 빠집니다." : "임시저장 질문을 삭제할까요?")) return;
    if (state.questionsMode !== "ok") {
      qaUi.notice = "저장하지 못했습니다. 질문은 그대로 두었습니다.";
      render();
      return;
    }
    var before = cloneRecord(question);
    if (stop) {
      question.publicationStatus = "withdrawn";
      question.updatedAt = new Date().toISOString();
      if (!persistNamed("questionsMode", KEYS.questions, state.questions) || !holdLinkedKnowledge(function (item) { return item.sourceQuestionId === id; }).ok) {
        restoreRecord(question, before);
        persistNamed("questionsMode", KEYS.questions, state.questions);
        qaUi.notice = "저장하지 못했습니다. 게시는 중단되지 않았습니다.";
        render();
        return;
      }
    } else {
      var index = state.questions.indexOf(question);
      state.questions.splice(index, 1);
      if (!persistNamed("questionsMode", KEYS.questions, state.questions)) {
        state.questions.splice(index, 0, before);
        qaUi.notice = "저장하지 못했습니다. 질문은 삭제되지 않았습니다.";
        render();
        return;
      }
      (before.attachments || []).forEach(function (file) {
        if (file && file.stored) deleteQaFile(id, file.fileId);
      });
    }
    qaUi.notice = stop ? "게시를 중단했습니다." : "질문을 삭제했습니다.";
    location.hash = "#/qa";
  }

  function removeAnswer(id) {
    var answer = findAnswer(id);
    if (!answer || answer.authorId !== currentUser().authorId) return;
    var stop = answer.publicationStatus !== "published" || !!answer.reviewedBy || answer.verificationStatus === "verified" || answer.verificationStatus === "returned" || answer.verificationStatus === "pending";
    var question = findQuestion(answer.questionId);
    var accepted = question && question.acceptedAnswerId === answer.answerId;
    if (accepted) stop = true;
    if (!window.confirm(stop ? "답변을 게시 중단할까요?" : "답변을 삭제할까요?")) return;
    if (state.answersMode !== "ok") {
      qaUi.notice = "저장하지 못했습니다. 답변은 그대로 두었습니다.";
      render();
      return;
    }
    var before = cloneRecord(answer);
    var qBefore = question ? cloneRecord(question) : null;
    if (stop) {
      answer.publicationStatus = "withdrawn";
      answer.updatedAt = new Date().toISOString();
      clearReview(answer);
      if (accepted) question.acceptedAnswerId = "";
      if (!persistNamed("answersMode", KEYS.answers, state.answers) || !persistNamed("questionsMode", KEYS.questions, state.questions) || !holdLinkedKnowledge(function (item) { return item.sourceAnswerId === id; }).ok) {
        restoreRecord(answer, before);
        if (qBefore) restoreRecord(question, qBefore);
        persistNamed("answersMode", KEYS.answers, state.answers);
        persistNamed("questionsMode", KEYS.questions, state.questions);
        qaUi.notice = "저장하지 못했습니다. 답변은 중단되지 않았습니다.";
        render();
        return;
      }
    } else {
      var index = state.answers.indexOf(answer);
      state.answers.splice(index, 1);
      if (!persistNamed("answersMode", KEYS.answers, state.answers)) {
        state.answers.splice(index, 0, before);
        qaUi.notice = "저장하지 못했습니다. 답변은 삭제되지 않았습니다.";
        render();
        return;
      }
      (before.attachments || []).forEach(function (file) {
        if (file && file.stored) deleteQaFile(id, file.fileId);
      });
    }
    qaUi.notice = stop ? "답변 게시를 중단했습니다." : "답변을 삭제했습니다.";
    render();
  }

  function myQuestionsHtml() {
    var mine = state.questions.filter(function (item) { return item.authorId === currentUser().authorId; })
      .sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
    if (!mine.length) return emptyArchive("아직 남긴 질문이 없어요.", "#/qa/new", "질문하기", "assets/pip-rest.png");
    return "<div class=\"qa-board\">" + mine.map(function (item) {
      return "<article class=\"qa-row\"><div><a class=\"qa-title\" href=\"#/qa/q/" + esc(item.questionId) + "\">" + esc(item.title) + "</a>" +
        "<p class=\"exp-meta\">" + esc(formatDate(item.createdAt)) + " · " + esc(item.category) + " · 답변 " + publicAnswers(item.questionId).length +
        " · " + esc(questionStatus(item)) + "</p></div>" +
        "<a class=\"btn btn-line\" href=\"#/qa/edit?id=" + esc(item.questionId) + "\">수정</a></article>";
    }).join("") + "</div>";
  }

  function myAnswersHtml() {
    var me = currentUser().authorId;
    var mine = state.answers.filter(function (item) { return item.authorId === me; }).filter(function (item) {
      var question = findQuestion(item.questionId);
      if (!question) return false;
      if (question.publicationStatus === "published" || question.authorId === me) return true;
      return false;
    }).sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
    if (!mine.length) return emptyArchive("아직 남긴 답변이 없어요.", "#/qa", "질문 보러 가기", "assets/pip-rest.png");
    return "<div class=\"qa-board\">" + mine.map(function (item) {
      var question = findQuestion(item.questionId);
      var accepted = question && question.acceptedAnswerId === item.answerId && item.publicationStatus === "published";
      return "<article class=\"qa-row\"><div><a class=\"qa-title\" href=\"#/qa/q/" + esc(question.questionId) + "\">" + esc(question.title) + "</a>" +
        "<p>" + esc(String(item.content || "").slice(0, 80)) + "</p>" +
        "<p class=\"exp-meta\">" + esc(formatDate(item.createdAt)) + " · " + (accepted ? "채택됨" : "미채택") + " · " + esc(verifyLabel(item)) + "</p></div>" +
        "<a class=\"btn btn-line\" href=\"#/qa/q/" + esc(question.questionId) + "\">상세</a></article>";
    }).join("") + "</div>";
  }

  function qaAdminStats() {
    var published = state.questions.filter(function (item) { return item.publicationStatus === "published"; });
    return [
      ["전체 공개 질문", published.length],
      ["답변 대기", published.filter(function (item) { return questionStatus(item) === "답변 대기"; }).length],
      ["답변 채택", published.filter(function (item) { return questionStatus(item) === "채택 완료"; }).length],
      ["지식 검토 요청", state.answers.filter(function (item) {
        var parent = findQuestion(item.questionId);
      return item.publicationStatus === "published" && item.verificationStatus === "pending" && parent && parent.publicationStatus === "published";
      }).length],
      ["검토 완료", state.answers.filter(function (item) { return item.verificationStatus === "verified" && item.publicationStatus === "published"; }).length],
      ["게시 중단", state.questions.filter(function (item) { return item.publicationStatus === "withdrawn"; }).length + state.answers.filter(function (item) { return item.publicationStatus === "withdrawn"; }).length]
    ];
  }

  function qaAdminList(params) {
    var q = (params.get("q") || "").trim().toLowerCase();
    var cat = params.get("cat") || "";
    var rows = state.questions.filter(function (item) { return item.publicationStatus !== "draft"; });
    rows = rows.filter(function (item) {
      if (cat && item.category !== cat) return false;
      if (!q) return true;
      return (item.title + " " + item.content).toLowerCase().indexOf(q) !== -1;
    });
    var stats = "<div class=\"stat-grid\">" + qaAdminStats().map(function (item) {
      return "<article class=\"stat-card\"><h2>" + item[0] + "</h2><p>" + item[1] + "</p></article>";
    }).join("") + "</div>";
    var list = rows.map(function (item) {
      return "<article class=\"qa-row\"><div><a href=\"#/studio/qa?id=" + esc(item.questionId) + "\"><strong>" + esc(item.title) + "</strong></a>" +
        "<p class=\"exp-meta\">" + esc(item.category) + " · " + esc(questionStatus(item)) + " · 답변 " + publicAnswers(item.questionId).length + "</p></div></article>";
    }).join("") || "<p class=\"empty\">표시할 공개 질문이 없습니다.</p>";
    return "<header class=\"studio-block\"><h1>Q&A 관리</h1><p>학생의 글을 대신 고치지 않습니다. 임시저장과 비공개 첨부는 보이지 않습니다. 모의 권한입니다.</p></header>" +
      stats + "<form id=\"qa-admin-search\" class=\"archive-tools\"><label>검색<input id=\"qa-admin-q\" type=\"search\" value=\"" + esc(params.get("q") || "") + "\"></label>" +
      "<label>카테고리<select id=\"qa-admin-cat\"><option value=\"\">전체</option>" + QA_CATEGORIES.map(function (name) {
        return "<option" + (cat === name ? " selected" : "") + ">" + esc(name) + "</option>";
      }).join("") + "</select></label><button class=\"btn btn-yellow\" type=\"submit\">검색</button></form><div class=\"qa-board\">" + list + "</div>";
  }

  function qaAdminDetail(id) {
    var question = findQuestion(id);
    if (!question || question.publicationStatus === "draft") {
      return "<a class=\"back-link\" href=\"#/studio/qa\">← Q&A 관리</a><article class=\"review-card\"><h1>열 수 없는 질문입니다.</h1><p>임시저장 질문은 관리자 화면에 나오지 않습니다.</p></article>";
    }
    var answers = state.answers.filter(function (item) { return item.questionId === question.questionId && item.publicationStatus !== "draft"; });
    var blocks = answers.map(function (answer) {
      var stamp = qaStamp(question, answer);
      return "<article class=\"review-panel\"><h2>" + esc(answer.answerId) + " · " + esc(verifyLabel(answer)) + "</h2><p>" + esc(answer.content) + "</p>" +
        "<p class=\"exp-meta\">활용 동의 " + (answer.knowledgeReuseConsent ? "있음" : "없음") + " · 질문 활용 동의 " + (question.knowledgeReuseConsent ? "있음" : "없음") + "</p>" +
        fileHtml(answer.attachments, false, answer.answerId) +
        "<form data-id=\"" + esc(answer.answerId) + "\" data-stamp=\"" + esc(stamp) + "\">" +
        "<label class=\"check\"><input type=\"checkbox\" name=\"match\"> 질문과 답변의 내용이 일치합니다.</label>" +
        "<label class=\"check\"><input type=\"checkbox\" name=\"evidence\"> 정보의 정확성과 근거를 확인했습니다.</label>" +
        "<label class=\"check\"><input type=\"checkbox\" name=\"rights\"> 개인정보와 저작권 문제가 없습니다.</label>" +
        "<label class=\"check\"><input type=\"checkbox\" name=\"consent\"> 작성자의 지식자료 활용 동의를 확인했습니다.</label>" +
        "<label class=\"check\"><input type=\"checkbox\" name=\"fit\"> 학과 구성원이 활용하기에 적절합니다.</label>" +
        "<label>검토 의견<textarea name=\"comment\" maxlength=\"1000\"></textarea></label>" +
        "<div class=\"archive-actions\">" +
        "<button type=\"button\" class=\"btn btn-blue\" data-qa-admin=\"verify\" data-id=\"" + esc(answer.answerId) + "\">검토 완료</button>" +
        "<button type=\"button\" class=\"btn btn-line\" data-qa-admin=\"return\" data-id=\"" + esc(answer.answerId) + "\">수정 요청</button>" +
        "<button type=\"button\" class=\"btn btn-line\" data-qa-admin=\"clear\" data-id=\"" + esc(answer.answerId) + "\">검토 해제</button>" +
        "<button type=\"button\" class=\"btn btn-line\" data-qa-admin=\"stop-answer\" data-id=\"" + esc(answer.answerId) + "\">답변 게시 중단</button>" +
        knowledgeConvertButton(question, answer) + "</div>" +
        "<p class=\"review-status\" role=\"status\"></p></form></article>";
    }).join("");
    return "<a class=\"back-link\" href=\"#/studio/qa\">← Q&A 관리</a><article class=\"review-card\"><h1>" + esc(question.title) + "</h1><p>" + esc(question.content) + "</p>" +
      "<p class=\"exp-meta\">활용 동의 " + (question.knowledgeReuseConsent ? "있음" : "없음") + "</p>" + fileHtml(question.attachments, false, question.questionId) +
      "<label>게시 중단 사유<textarea id=\"qa-stop-reason\" maxlength=\"1000\"></textarea></label>" +
      "<button type=\"button\" class=\"btn btn-line\" data-qa-admin=\"stop-question\" data-id=\"" + esc(question.questionId) + "\">질문 게시 중단</button>" +
      "<p id=\"qa-admin-status\" role=\"status\"></p></article>" + blocks;
  }

  function logQa(action, targetType, targetId, before, after, reason) {
    // 이 함수를 쓰는 곳(예전 Q&A·자료·FAQ·회원·동아리 처리)은 모두 브라우저에만 저장된다.
    // 서버에는 반영되지 않으므로 운영기록도 남기지 않는다. 경험카드 승인·반려·공개 중단 기록은 따로 남는다.
    if (cloud.on) return true;
    var now = new Date().toISOString();
    var log = {
      logId: nextLogId(),
      adminId: currentUser().authorId,
      recordId: "",
      targetType: targetType,
      targetId: targetId,
      action: action,
      beforeStatus: before,
      afterStatus: after,
      reason: reason || "",
      createdAt: now
    };
    state.logs.push(log);
    if (!persistLogs()) {
      state.logs.pop();
      return false;
    }
    return true;
  }

  function commitQaAdmin(action, id) {
    function fail(message) {
      var status = document.querySelector("form[data-id=\"" + id + "\"] .review-status") || document.getElementById("qa-admin-status");
      if (status) status.textContent = message;
      return;
    }
    if (!isAdmin()) return fail("관리자만 처리할 수 있습니다.");
    if (state.logsMode !== "ok" || state.questionsMode !== "ok" || state.answersMode !== "ok") return fail("저장소를 사용할 수 없어 처리하지 않았습니다.");
    if (action === "stop-question") {
      var question = findQuestion(id);
      var storedQ = readStoredItem(KEYS.questions, "questionId", id);
      if (!question || !storedQ || question.publicationStatus === "draft") return fail("게시된 질문만 중단할 수 있습니다.");
      var reason = (document.getElementById("qa-stop-reason") || {}).value || "";
      reason = String(reason).trim();
      if (!reason) return fail("사유를 입력해 주세요.");
      var snap = cloneRecord(question);
      question.publicationStatus = "withdrawn";
      question.withdrawReason = reason;
      question.updatedAt = new Date().toISOString();
      if (!persistNamed("questionsMode", KEYS.questions, state.questions) || !holdLinkedKnowledge(function (item) { return item.sourceQuestionId === id; }).ok) {
        restoreRecord(question, snap);
        persistNamed("questionsMode", KEYS.questions, state.questions);
        return fail("질문 저장에 실패해 처리하지 않았습니다.");
      }
      if (!logQa("질문 게시 중단", "question", id, snap.publicationStatus, "withdrawn", reason)) {
        restoreRecord(question, snap);
        persistNamed("questionsMode", KEYS.questions, state.questions);
        return fail("운영기록 저장에 실패해 질문 상태도 되돌렸습니다.");
      }
      studioNotice = "질문 게시를 중단했습니다.";
      location.hash = "#/studio/qa";
      return;
    }
    var answer = findAnswer(id);
    var storedA = readStoredItem(KEYS.answers, "answerId", id);
    var parent = answer ? findQuestion(answer.questionId) : null;
    var storedParent = parent ? readStoredItem(KEYS.questions, "questionId", parent.questionId) : null;
    if (!answer || !storedA || !parent || !storedParent) return fail("답변을 찾지 못했습니다.");
    var form = document.querySelector("form[data-id=\"" + id + "\"]");
    if (!form || form.getAttribute("data-stamp") !== qaStamp(storedParent, storedA) || qaStamp(parent, answer) !== form.getAttribute("data-stamp")) {
      return fail("내용이 바뀌어 이 화면에서는 처리할 수 없습니다.");
    }
    var comment = form.elements.comment ? form.elements.comment.value.trim() : "";
    var snapA = cloneRecord(answer);
    var snapQ = cloneRecord(parent);
    var now = new Date().toISOString();
    if (action === "verify") {
      var names = ["match", "evidence", "rights", "consent", "fit"];
      if (names.some(function (name) { return !form.elements[name] || !form.elements[name].checked; })) return fail("검토 항목을 모두 확인해 주세요.");
      if (answer.knowledgeReuseConsent !== true || parent.knowledgeReuseConsent !== true) return fail("작성자의 지식자료 활용 동의가 없어 검토 완료로 저장하지 않았습니다.");
      answer.verificationStatus = "verified";
      answer.reviewedBy = currentUser().authorId;
      answer.reviewedAt = now;
      answer.reviewComment = comment;
      answer.updatedAt = now;
      if (!persistNamed("answersMode", KEYS.answers, state.answers)) {
        restoreRecord(answer, snapA);
        return fail("답변 저장에 실패해 처리하지 않았습니다.");
      }
      if (!logQa("Q&A 지식 검토 완료", "answer", id, snapA.verificationStatus || "none", "verified", comment)) {
        restoreRecord(answer, snapA);
        persistNamed("answersMode", KEYS.answers, state.answers);
        return fail("운영기록 저장에 실패해 검토 상태도 되돌렸습니다.");
      }
      studioNotice = "지식 검토를 완료했습니다. 지식자료로 복제하지는 않았습니다.";
    } else if (action === "return") {
      if (!comment) return fail("사유를 입력해 주세요.");
      answer.verificationStatus = "returned";
      answer.reviewedBy = currentUser().authorId;
      answer.reviewedAt = now;
      answer.reviewComment = comment;
      answer.updatedAt = now;
      if (!persistNamed("answersMode", KEYS.answers, state.answers)) {
        restoreRecord(answer, snapA);
        return fail("답변 저장에 실패해 처리하지 않았습니다.");
      }
      if (!logQa("수정 요청", "answer", id, snapA.verificationStatus || "none", "returned", comment)) {
        restoreRecord(answer, snapA);
        persistNamed("answersMode", KEYS.answers, state.answers);
        return fail("운영기록 저장에 실패해 검토 상태도 되돌렸습니다.");
      }
      studioNotice = "수정 요청을 저장했습니다. 답변 본문은 바꾸지 않았습니다.";
    } else if (action === "clear") {
      answer.verificationStatus = "none";
      answer.updatedAt = now;
      if (!persistNamed("answersMode", KEYS.answers, state.answers)) {
        restoreRecord(answer, snapA);
        return fail("답변 저장에 실패해 처리하지 않았습니다.");
      }
      if (!holdLinkedKnowledge(function (item) { return item.sourceAnswerId === id; }).ok) {
        restoreRecord(answer, snapA);
        persistNamed("answersMode", KEYS.answers, state.answers);
        return fail("연결된 지식자료 상태를 바꾸지 못했습니다.");
      }
      if (!logQa("검토 상태 해제", "answer", id, snapA.verificationStatus || "none", "none", comment)) {
        restoreRecord(answer, snapA);
        persistNamed("answersMode", KEYS.answers, state.answers);
        return fail("운영기록 저장에 실패해 검토 상태도 되돌렸습니다.");
      }
      studioNotice = "검토 상태를 해제했습니다.";
    } else if (action === "stop-answer") {
      if (!comment) return fail("사유를 입력해 주세요.");
      answer.publicationStatus = "withdrawn";
      answer.withdrawReason = comment;
      answer.updatedAt = now;
      if (parent.acceptedAnswerId === answer.answerId) parent.acceptedAnswerId = "";
      if (!persistNamed("answersMode", KEYS.answers, state.answers) || !persistNamed("questionsMode", KEYS.questions, state.questions) || !holdLinkedKnowledge(function (item) { return item.sourceAnswerId === id; }).ok) {
        restoreRecord(answer, snapA);
        restoreRecord(parent, snapQ);
        persistNamed("answersMode", KEYS.answers, state.answers);
        persistNamed("questionsMode", KEYS.questions, state.questions);
        return fail("저장에 실패해 처리하지 않았습니다.");
      }
      if (!logQa("답변 게시 중단", "answer", id, snapA.publicationStatus, "withdrawn", comment)) {
        restoreRecord(answer, snapA);
        restoreRecord(parent, snapQ);
        persistNamed("answersMode", KEYS.answers, state.answers);
        persistNamed("questionsMode", KEYS.questions, state.questions);
        return fail("운영기록 저장에 실패해 답변 상태도 되돌렸습니다.");
      }
      studioNotice = "답변 게시를 중단했습니다. 본문은 바꾸지 않았습니다.";
    } else return fail("처리할 수 없는 요청입니다.");
    render();
  }

  var KNOWLEDGE_TYPES = ["공식 안내자료", "업무 안내", "활동 노하우", "참고자료", "검토된 Q&A 답변", "기타"];
  var FAQ_CATEGORIES = ["서비스 이용", "기록 및 경험카드", "공개 및 개인정보", "라이브러리", "MY ARCHIVE", "계정 설정", "추천 기능", "Q&A", "기타"];

  function ensureExtraFaqs(list) {
    var rows = [
      ["계정 설정", "닉네임은 어떻게 바꾸나요?", "프로필 메뉴의 나의 계정에서 닉네임을 수정한 뒤 저장하면 바뀝니다.", "닉네임,계정"],
      ["계정 설정", "회원 탈퇴는 어떻게 하나요?", "나의 계정에서 회원 탈퇴를 누르면 확인 후 계정과 작성한 기록이 삭제됩니다. 삭제 후에는 되돌릴 수 없습니다.", "탈퇴,계정"],
      ["추천 기능", "내 관심 분야와 관련된 경험카드가 있나요?", "관심 있는 분야를 이어서 말해 주세요. 예: 정책 제안에 관심 있어요. 공개된 경험카드 중에서 관련된 기록을 찾아 드립니다.", "관심,추천,경험카드"],
      ["추천 기능", "참여할 만한 교내 활동은 어디서 찾나요?", "가천대학교 비교과 통합 플랫폼 윈드에서 교내 활동을 찾아볼 수 있습니다. https://wind.gachon.ac.kr/", "윈드,교내,활동"]
    ];
    var changed = false;
    rows.forEach(function (row) {
      if (list.some(function (item) { return item && item.question === row[1]; })) return;
      list.push({
        faqId: "FAQ" + String(list.length + 1).padStart(2, "0"),
        category: row[0],
        question: row[1],
        answer: FAQ_UPDATES[row[1]] || row[2],
        keywords: row[3].split(","),
        order: list.length + 1,
        publicationStatus: "published",
        archived: false,
        createdBy: "A01",
        createdAt: "2026-12-13T00:00:00.000Z",
        updatedAt: "2026-12-13T00:00:00.000Z"
      });
      changed = true;
    });
    list.forEach(function (item) {
      if (item && item.question === "학과 공개를 요청하면 바로 공개되나요?" && String(item.answer || "").indexOf("동아리 공개") === -1) {
        item.answer = "나만 보기와 동아리원 공개는 바로 반영돼요. 학과 전체 공개는 관리자가 승인한 뒤에 다른 사람에게 보여요.";
        changed = true;
      }
    });
    if (updateFaqAnswers(list)) changed = true;
    return changed;
  }

  var FAQ_UPDATES = {
    "경험카드는 어떻게 작성하나요?": "RECORD에서 활동명·연도·유형을 적고, 자료가 있으면 파일을 첨부해요. 다음 단계에서 ① 활동 개요 ② 문제와 해결 ③ 다음 사람을 위한 조언 순서로 정리한 뒤 공개 범위를 골라요.",
    "P-ONCE와 P-TRACE는 무엇인가요?": "P-ONCE는 활동의 기본 정보와 자료를 등록하는 단계예요. P-TRACE는 활동 개요, 문제와 해결, 다음 사람을 위한 조언을 정리하는 단계예요.",
    "P-PASSPORT에서는 무엇을 하나요?": "작성자 확인과 공개 범위를 정해요. 나만 보기, 우리 동아리(바로 공개), 행정학과 전체(관리자 승인 후 공개)를 고를 수 있고, 익명으로도 공유할 수 있어요.",
    "참여할 만한 교내 활동은 어디서 찾나요?": "가천대학교 비교과 통합 플랫폼 WIND에서 교내 활동을 찾아볼 수 있어요. 활동 추천 페이지에서는 분야별 공모전과 대외활동도 연결해 드려요."
  };
  function updateFaqAnswers(list) {
    var changed = false;
    list.forEach(function (item) {
      var next = item && FAQ_UPDATES[item.question];
      if (next && item.answer !== next) { item.answer = next; changed = true; }
    });
    return changed;
  }

  function seedFaqs() {
    var rows = [
      ["서비스 이용", "P∞INFINITE는 어떤 서비스인가요?", "행정학과 학생의 활동 기록을 경험카드로 남기고, 공개가 승인된 카드를 라이브러리에서 보며, 질문과 답변을 나누는 교육용 서비스입니다. 기록은 서버에 저장됩니다.", "서비스,기록"],
      ["기록 및 경험카드", "경험카드는 어떻게 작성하나요?", "RECORD에서 P-ONCE로 활동명과 내용을 저장합니다. 이어서 P-TRACE에서 상황, 어려움, 행동, 교훈을 적고 P-PASSPORT에서 공개 범위를 정합니다.", "작성,P-ONCE"],
      ["기록 및 경험카드", "P-ONCE와 P-TRACE는 무엇인가요?", "P-ONCE는 활동 자료를 등록하는 단계입니다. P-TRACE는 그 경험을 네 가지 질문으로 정리하는 단계입니다.", "P-ONCE,P-TRACE"],
      ["공개 및 개인정보", "P-PASSPORT에서는 무엇을 하나요?", "작성자 확인과 공개 범위를 정합니다. 나만 보기, 우리 동아리, 행정학과 전체를 고를 수 있습니다. 학과 전체는 관리자의 승인 뒤에 라이브러리에 나타납니다.", "공개"],
      ["공개 및 개인정보", "기록을 다른 학생에게 공개하지 않아도 되나요?", "네. 새 기록은 비공개 초안이고, 나만 보기로 둘 수 있습니다.", "비공개"],
      ["공개 및 개인정보", "학과 공개를 요청하면 바로 공개되나요?", "나만 보기와 동아리원 공개는 바로 반영돼요. 학과 전체 공개는 관리자가 승인한 뒤에 다른 사람에게 보여요.", "검토,승인"],
      ["공개 및 개인정보", "공개한 경험카드를 다시 비공개로 변경할 수 있나요?", "네. MY ARCHIVE의 기록 관리 → 공개 관리에서 ‘나만 보기’로 바꾸면 비공개가 됩니다.", "철회"],
      ["공개 및 개인정보", "첨부파일도 자동으로 공개되나요?", "아니요. 경험카드의 원본 파일은 자동으로 공개되지 않습니다. Q&A 첨부파일도 작성자가 따로 공개에 동의해야 다른 사람에게 보입니다.", "파일"],
      ["라이브러리", "다른 학생의 경험카드를 저장할 수 있나요?", "열람할 수 있는 카드에는 저장 표시를 남길 수 있습니다. 기록 관리는 MY ARCHIVE의 동아리 활동 기록에서 합니다.", "북마크"],
      ["MY ARCHIVE", "작성 중인 기록은 어디에서 확인하나요?", "MY ARCHIVE의 작성 중 필터에서 확인하고 이어 작성할 수 있습니다.", "작성 중"],
      ["Q&A", "Q&A 답변 채택과 관리자 검토는 어떻게 다른가요?", "채택은 질문 작성자가 도움이 된 답변을 고른 것입니다. 관리자 검토는 지식자료 후보인지 확인한 것입니다. 채택만으로 검증된 지식이나 공식 안내가 되지 않습니다.", "채택,검토"],
      ["Q&A", "지식자료 활용 동의는 필수인가요?", "아니요. 동의하지 않아도 질문과 답변을 등록할 수 있습니다. 관리자가 그 내용을 지식자료로 쓰려면 작성자의 별도 동의가 필요합니다.", "동의"],
      ["계정 설정", "닉네임은 어떻게 바꾸나요?", "프로필 메뉴의 나의 계정에서 닉네임을 수정한 뒤 저장하면 바뀝니다.", "닉네임,계정"],
      ["계정 설정", "회원 탈퇴는 어떻게 하나요?", "나의 계정에서 회원 탈퇴를 누르면 확인 후 계정과 작성한 기록이 삭제됩니다. 삭제 후에는 되돌릴 수 없습니다.", "탈퇴,계정"],
      ["추천 기능", "내 관심 분야와 관련된 경험카드가 있나요?", "관심 있는 분야를 이어서 말해 주세요. 예: 정책 제안에 관심 있어요. 공개된 경험카드 중에서 관련된 기록을 찾아 드립니다.", "관심,추천,경험카드"],
      ["추천 기능", "참여할 만한 교내 활동은 어디서 찾나요?", "가천대학교 비교과 통합 플랫폼 윈드에서 교내 활동을 찾아볼 수 있습니다. https://wind.gachon.ac.kr/", "윈드,교내,활동"]
    ];
    return rows.map(function (row, index) {
      return {
        faqId: "FAQ" + String(index + 1).padStart(2, "0"),
        category: row[0],
        question: row[1],
        answer: FAQ_UPDATES[row[1]] || row[2],
        keywords: row[3].split(","),
        order: index + 1,
        publicationStatus: "published",
        archived: false,
        createdBy: "A01",
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z"
      };
    });
  }

  function holdLinkedKnowledge(match) {
    var snaps = [];
    state.knowledge.forEach(function (item) {
      if (!item || item.archived || !match(item)) return;
      if (item.publicationStatus !== "published" && item.verificationStatus !== "verified") return;
      snaps.push(cloneRecord(item));
      item.publicationStatus = "withdrawn";
      item.verificationStatus = "needs_review";
      item.rightsConfirmed = false;
      item.updatedAt = new Date().toISOString();
    });
    if (!snaps.length) return { ok: true };
    if (!persistNamed("knowledgeMode", KEYS.knowledge, state.knowledge)) {
      snaps.forEach(function (snap) {
        var live = state.knowledge.filter(function (item) { return item.knowledgeId === snap.knowledgeId; })[0];
        if (live) restoreRecord(live, snap);
      });
      return { ok: false };
    }
    return { ok: true };
  }

  function knowledgeNeedsRefresh(item) {
    if (!item || item.archived || !item.nextReviewAt) return false;
    var due = String(item.nextReviewAt).slice(0, 10);
    var today = new Date().toISOString().slice(0, 10);
    if (due >= today) return false;
    var verified = item.lastVerifiedAt ? String(item.lastVerifiedAt).slice(0, 10) : "";
    return !verified || verified < due;
  }

  function knowledgeIsPublic(item) {
    return !!(item && !item.archived && item.publicationStatus === "published" && item.visibility && item.visibility !== "internal" && item.verificationStatus === "verified" && item.accuracyConfirmed && item.sourceConfirmed && item.rightsConfirmed && item.authorityConfirmed);
  }

  function askSources(user) {
    user = user || currentUser();
    if (!canUseService(user)) return { cards: [], knowledge: [], faqs: [] };
    return {
      cards: state.records.filter(function (record) {
        if (!isClubActivityRecord(record) || record.held === true) return false;
        if (record.authorVerified !== true || record.shareConsent !== true || record.status !== "approved") return false;
        if (record.visibility === "department") return true;
        if (record.visibility === "club") return isActiveMember(user.authorId, record.groupId);
        return false;
      }).sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); }),
      knowledge: state.knowledge.filter(function (item) {
        if (!knowledgeIsPublic(item) || knowledgeNeedsRefresh(item)) return false;
        var question = item.sourceQuestionId ? findQuestion(item.sourceQuestionId) : null;
        var answer = item.sourceAnswerId ? findAnswer(item.sourceAnswerId) : null;
        if (item.sourceQuestionId && (!question || question.publicationStatus !== "published" || question.knowledgeReuseConsent !== true)) return false;
        if (item.sourceAnswerId && (!answer || answer.publicationStatus !== "published" || answer.knowledgeReuseConsent !== true || answer.verificationStatus !== "verified")) return false;
        if (item.visibility === "club") return isActiveMember(user.authorId, item.groupId);
        return item.visibility === "department";
      }),
      faqs: state.faqs.filter(function (item) { return item && !item.archived && item.publicationStatus === "published"; })
    };
  }

  var ASK_STOP = {
    "어떻게": true, "궁금해요": true, "궁금합니다": true, "알려주세요": true, "해주세요": true,
    "무엇": true, "뭐": true, "왜": true, "언제": true, "어디": true, "누구": true, "어떤": true,
    "하나요": true, "할까요": true, "인가요": true, "있나요": true, "있을까요": true, "되나요": true,
    "입니다": true, "이에요": true, "예요": true, "하는": true, "하고": true, "에서": true, "으로": true,
    "대한": true, "대해": true, "그리고": true, "또는": true, "수": true, "좀": true, "및": true, "등": true,
    "그": true, "이": true, "저": true, "것": true, "또": true, "더": true, "잘": true, "요": true, "관련": true,
    "the": true, "a": true, "an": true, "is": true, "are": true, "how": true, "what": true, "why": true,
    "please": true, "can": true, "me": true, "my": true, "to": true, "of": true, "in": true, "for": true
  };

  function askFold(value) {
    return String(value || "").toLowerCase().replace(/[^0-9a-z가-힣]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function askCompact(value) {
    return askFold(value).replace(/ /g, "");
  }

  function askStem(token) {
    return String(token || "").replace(/(에서는|에서의|으로는|으로서|인가요|할까요|하나요|되나요|있어요|없어요|입니다|습니까|합니까|이에요|예요|에서|부터|까지|으로|이라는|해요|나요|어요|아요|은|는|이|가|을|를|의|에|와|과|로|도|만|요)$/g, "");
  }

  function askAddAnchor(bag, text) {
    askFold(text).split(" ").forEach(function (token) {
      var stem = askStem(token);
      if (stem.length >= 2 && !ASK_STOP[stem]) bag.push(stem);
    });
    var whole = askCompact(text);
    if (whole.length >= 2 && !ASK_STOP[whole]) bag.push(whole);
  }

  function askAnchorList(sources) {
    var bag = [];
    sources.faqs.forEach(function (item) {
      askAddAnchor(bag, item.question);
      askAddAnchor(bag, item.category);
      (item.keywords || []).forEach(function (word) { askAddAnchor(bag, word); });
    });
    sources.cards.forEach(function (item) {
      askAddAnchor(bag, item.title);
      askAddAnchor(bag, item.category);
      (item.tags || []).forEach(function (word) { askAddAnchor(bag, word); });
    });
    sources.knowledge.forEach(function (item) {
      askAddAnchor(bag, item.title);
      askAddAnchor(bag, item.category);
      askAddAnchor(bag, item.knowledgeType);
      (item.tags || []).forEach(function (word) { askAddAnchor(bag, word); });
      (item.relatedQuestions || []).forEach(function (word) { askAddAnchor(bag, word); });
    });
    var seen = {};
    return bag.filter(function (word) {
      if (seen[word]) return false;
      seen[word] = true;
      return true;
    });
  }

  function askKeywords(question, sources) {
    var compactQuery = askCompact(question);
    var found = askAnchorList(sources).filter(function (word) {
      return compactQuery.indexOf(word) !== -1;
    }).sort(function (a, b) { return b.length - a.length; });
    var keywords = [];
    found.forEach(function (word) {
      if (keywords.some(function (kept) { return kept.indexOf(word) !== -1; })) return;
      keywords.push(word);
    });
    var fallback = [];
    askFold(question).split(" ").forEach(function (token) {
      var stem = askStem(token);
      if (stem.length >= 2 && !ASK_STOP[stem] && fallback.indexOf(stem) === -1) fallback.push(stem);
    });
    var core = compactQuery;
    Object.keys(ASK_STOP).sort(function (a, b) { return b.length - a.length; }).forEach(function (word) {
      if (word.length >= 2) core = core.split(word).join("");
    });
    var covered = core;
    keywords.forEach(function (word) { covered = covered.split(word).join(""); });
    var ratio = core.length ? (core.length - covered.length) / core.length : 0;
    if (!keywords.length || ratio < 0.6) keywords = fallback;
    return keywords.slice(0, 8);
  }

  function askHitScore(parts, keywords) {
    var total = 0;
    var joined = askCompact(parts.map(function (part) { return part.text; }).join(" "));
    var covered = keywords.every(function (word) { return joined.indexOf(word) !== -1; });
    if (!covered) return 0;
    keywords.forEach(function (word) {
      var best = 0;
      parts.forEach(function (part) {
        if (part.text && askCompact(part.text).indexOf(word) !== -1) best = Math.max(best, part.weight);
      });
      total += best;
    });
    return total;
  }

  function interestTopic(question) {
    var raw = String(question || "").trim();
    if (!raw || raw === "내 관심 분야와 관련된 경험카드가 있나요?") return null;
    if (!/관심|추천/.test(raw)) return null;
    var drop = { "관심": true, "분야": true, "관련": true, "경험카드": true, "경험": true, "카드": true, "추천": true, "찾아": true, "찾아줘": true };
    var parts = [];
    askFold(raw).split(" ").forEach(function (token) {
      var stem = askStem(token);
      if (stem.length < 2 || ASK_STOP[stem] || drop[stem] || drop[token]) return;
      if (parts.indexOf(stem) === -1) parts.push(stem);
    });
    return parts;
  }

  function searchAsk(question, user) {
    var sources = askSources(user);
    var key = askCompact(question);
    var exact = sources.faqs.find(function (faq) { return askCompact(faq.question) === key; });
    if (!exact && /^(회원탈퇴|계정삭제|탈퇴)(는|를|하고|하는|하려면|신청)?(어케|어떻게|방법|하고싶|해|하|할|$)/.test(key) && !/취소|복구|철회|후에|다시|재가입/.test(key)) {
      exact = sources.faqs.find(function (faq) { return faq.question === "회원 탈퇴는 어떻게 하나요?"; });
    }
    if (exact) return { keywords: exact.keywords || [], items: [{type:"faq", id:exact.faqId, item:exact, keywords:exact.keywords || []}] };
    var topic = interestTopic(question);
    if (topic) {
      var hits = topic.length ? sources.cards.filter(function (card) {
        var hay = askCompact([card.title, card.category, (card.tags || []).join(" "), storyText(card)].join(" "));
        return topic.some(function (word) { return hay.indexOf(askCompact(word)) !== -1; });
      }).slice(0, 3) : [];
      return {
        guide: "interest",
        topic: topic.join(" "),
        keywords: topic,
        items: hits.map(function (item) {
          return { type: "card", id: item.recordId, score: 1, keywords: topic, item: item };
        })
      };
    }
    var keywords = askKeywords(question, sources);
    var items = [];
    if (!keywords.length) return { keywords: [], items: [] };
    sources.faqs.forEach(function (item) {
      var score = askHitScore([
        { text: item.question, weight: 8 },
        { text: (item.keywords || []).join(" "), weight: 7 },
        { text: item.category, weight: 3 },
        { text: item.answer, weight: 2 }
      ], keywords);
      if (score >= 8) items.push({ type: "faq", id: item.faqId, score: score, keywords: keywords, item: item });
    });
    sources.knowledge.forEach(function (item) {
      var score = askHitScore([
        { text: item.title, weight: 8 },
        { text: (item.relatedQuestions || []).join(" "), weight: 8 },
        { text: (item.tags || []).join(" "), weight: 7 },
        { text: item.category, weight: 4 },
        { text: item.summary, weight: 3 },
        { text: item.content, weight: 2 },
        { text: item.knowledgeType, weight: 2 }
      ], keywords);
      if (score >= 8) items.push({ type: "knowledge", id: item.knowledgeId, score: score, keywords: keywords, item: item });
    });
    sources.cards.forEach(function (item) {
      var score = askHitScore([
        { text: item.title, weight: 8 },
        { text: (item.tags || []).join(" "), weight: 7 },
        { text: item.category, weight: 4 },
        { text: storyText(item), weight: 2 }
      ], keywords);
      if (score >= 8) items.push({ type: "card", id: item.recordId, score: score, keywords: keywords, item: item });
    });
    items.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.id).localeCompare(String(b.id));
    });
    return { keywords: keywords, items: items.slice(0, 3) };
  }

  function askHref(type, id) {
    if (type === "faq") return "";
    if (type === "card") return "#/card/" + encodeURIComponent(id);
    if (type === "knowledge") return "#/knowledge/" + encodeURIComponent(id);
    return "#/ask";
  }

  function askTypeLabel(type) {
    if (type === "faq") return "FAQ";
    if (type === "card") return "LIBRARY";
    return "지식자료";
  }

  function askSourceBlock(entry) {
    var item = entry.item;
    var sourceHref = askHref(entry.type, entry.id);
    var link = sourceHref ? "<a class=\"btn btn-line\" href=\"" + sourceHref + "\">원본 자료 보기</a>" : "";
    if (entry.type === "faq") {
      var wind = String(item.answer || "").indexOf("wind.gachon.ac.kr") !== -1
        ? '<p><a class="btn btn-line" href="https://wind.gachon.ac.kr/" target="_blank" rel="noopener noreferrer">가천대 윈드 바로가기</a> <a class="btn btn-line" href="#/recommend">활동 추천 페이지 보기</a></p>'
        : "";
      return "<section class=\"ask-source\"><p class=\"kicker\">FAQ</p><h3>" + esc(item.question) + "</h3><p class=\"ask-copy\">" + esc(item.answer) + "</p>" + wind + link + "</section>";
    }
    if (entry.type === "knowledge") {
      var sourceBits = [item.sourceTitle, item.sourceOrganization].filter(Boolean);
      var url = validLink(item.sourceUrl) ? "<p><a href=\"" + esc(item.sourceUrl) + "\" rel=\"noopener noreferrer\">" + esc(item.sourceUrl) + "</a></p>" : "";
      return "<section class=\"ask-source\"><p class=\"kicker\">지식자료</p><h3>" + esc(item.title) + "</h3><p class=\"exp-meta\">" + esc(item.knowledgeType || "자료") + " · 최종 확인 " + esc(item.lastVerifiedAt ? formatDate(item.lastVerifiedAt) : "없음") + "</p>" +
        (item.summary ? "<p class=\"ask-copy\">" + esc(item.summary) + "</p>" : "") +
        "<p class=\"ask-copy\">" + esc(item.content || "") + "</p>" +
        "<p>출처: " + esc(sourceBits.join(" · ") || "출처 이름 없음") + "</p>" + url + link + "</section>";
    }
    var fields = [["활동 개요", answerText(item, "action")]].concat(problemsOf(item).map(function (p) {
      return ["부딪힌 문제", [p.what, p.how].filter(Boolean).join(" → ")];
    }), [["다시 한다면", item.nextTime], ["배운 점", item.lesson]]).filter(function (pair) { return traceComparable(pair[1]); });
    var matched = fields.filter(function (pair) {
      return entry.keywords.some(function (word) { return askCompact(pair[1]).indexOf(word) !== -1; });
    });
    if (!matched.length) matched = fields;
    return "<section class=\"ask-source\"><p class=\"kicker\">LIBRARY · 학생 경험</p><h3>" + esc(item.title) + "</h3><p class=\"field-hint\">이 내용은 학생 개인의 경험이며 학과의 공식 행정지침이 아닙니다.</p>" +
      matched.slice(0, 3).map(function (pair) { return "<p><strong>" + pair[0] + "</strong><br><span class=\"ask-copy\">" + esc(cardPhrase(pair[1])) + "</span></p>"; }).join("") +
      link + "</section>";
  }

  function askLeaveButton(question) {
    return '<p><button type="button" class="btn btn-blue" data-qa-leave="' + esc(question) + '">Q&amp;A에 질문 남기기</button></p>';
  }

  function askAnswerHtml(question, result, previousRefs) {
    if (result.guide === "interest") {
      var found = result.items.length
        ? "<p>" + esc(result.topic) + "와 관련된 공개 경험카드입니다.</p>" + result.items.map(askSourceBlock).join("")
        : "<p>" + (result.topic ? "지금은 그 분야로 공개된 경험카드가 없어요." : "관심 있는 분야를 같이 말해 주세요. 예: 정책 제안에 관심 있어요.") + "</p>";
      return found +
        "<p>비슷한 기록에서 부딪힌 문제와 해결 방법을 보고, 다음에 해볼 방향을 정해 보면 좋아요.</p>" +
        '<p><a class="btn btn-line" href="https://wind.gachon.ac.kr/" target="_blank" rel="noopener noreferrer">가천대 윈드 바로가기</a></p>' +
        (result.items.length ? "" : askLeaveButton(question));
    }
    if (!result.items.length) {
      return "<p>정확한 답을 찾지 못했어요. Q&amp;A로 질문을 옮겨 드릴까요?</p><p class=field-hint>내용과 공개 범위를 확인한 뒤 직접 등록할 수 있어요.</p>" + askLeaveButton(question);
    }
    var fresh = {};
    result.items.forEach(function (entry) { fresh[entry.type + ":" + entry.id] = true; });
    var dropped = (previousRefs || []).some(function (ref) { return ref && ref.id && !fresh[ref.type + ":" + ref.id]; });
    var conflict = result.items.length > 1 ? "<p>여러 자료를 찾았어요. 내용이 서로 다를 수 있어 어느 하나가 맞다고 단정하지 않습니다. 원본을 각각 확인해 주세요.</p>" : "";
    var hidden = dropped ? "<p>이전에 참고했던 자료 중 지금은 공개되지 않거나 열람할 수 없는 항목은 빼 두었어요.</p>" : "";
    var refs = "<ul class=\"plain-list\">" + result.items.map(function (entry) {
      var name = entry.type === "faq" ? entry.item.question : entry.item.title;
      var detailHref = askHref(entry.type, entry.id);
      var detail = detailHref ? " <a href=\"" + detailHref + "\">상세 보기</a>" : "";
      return "<li>" + askTypeLabel(entry.type) + " — " + esc(name) + detail + "</li>";
    }).join("") + "</ul>";
    var first = result.items[0];
    var body = first.type === "faq" && askCompact(first.item.question) === askCompact(question) && String(first.item.answer || "").indexOf("wind.gachon.ac.kr") === -1
      ? '<p class="ask-copy">' + esc(first.item.answer) + '</p>'
      : askSourceBlock(first);
    var more = result.items.length > 1 ? '<details><summary>다른 답변 보기</summary>' + conflict + result.items.slice(1).map(askSourceBlock).join("") + '</details>' : "";
    return hidden + body + askShortcut(first) + more + '<details><summary>참고 자료 보기</summary>' + refs + '</details>';
  }

  function askShortcut(first) {
    if (first.type === "card") return '<a class="btn btn-line" href="#/library/search">경험카드 더 보기 →</a>';
    if (first.type !== "faq") return "";
    var f = first.item;
    var route = {
      "계정 설정": ["profile","나의 계정"],
      "공개 및 개인정보": ["archive","MY ARCHIVE"],
      "MY ARCHIVE": ["archive","MY ARCHIVE"],
      "기록 및 경험카드": ["record","경험카드 작성하기"],
      "라이브러리": ["library","LIBRARY 둘러보기"],
      "추천 기능": ["recommend","활동 추천 보기"]
    }[f.category];
    if (/관심 분야/.test(f.question)) route = ["library/search","경험카드 찾기"];
    if (f.category === "Q&A") return '<button type="button" class="btn btn-line" data-ask-tab="qa">Q&amp;A 보기 →</button>';
    return Array.isArray(route) ? '<a class="btn btn-line" href="#/' + route[0] + '">' + route[1] + ' →</a>' : "";
  }

  function askNext(message, result, messages) {
    var sources = askSources(currentUser());
    var used = new Set(messages.map(function(m){ return askCompact(m.question); }));
    messages.forEach(function(m){
      var ref = (m.sourceReferences || [])[0];
      if (ref && ref.type === "faq") used.add(ref.id);
    });
    var top = result.items[0];
    if (top && top.type === "faq") used.add(top.id);
    var category = top && top.type === "faq" ? top.item.category : "추천 기능";
    if (!top) {
      if (/계정|탈퇴|닉네임|로그인|가입/.test(message.question)) category = "계정 설정";
      else if (/공개|철회|승인|개인정보/.test(message.question)) category = "공개 및 개인정보";
      else if (/작성|기록|경험카드/.test(message.question)) category = "기록 및 경험카드";
    }
    var context = askCompact(message.question + " " + (result.keywords || []).join(" "));
    var related = {
      "계정 설정":["공개 및 개인정보","MY ARCHIVE"],
      "공개 및 개인정보":["MY ARCHIVE","기록 및 경험카드"],
      "기록 및 경험카드":["MY ARCHIVE","공개 및 개인정보"],
      "MY ARCHIVE":["기록 및 경험카드","공개 및 개인정보"],
      "추천 기능":["라이브러리","기록 및 경험카드"],
      "라이브러리":["추천 기능","공개 및 개인정보"]
    };
    function score(f) {
      var n = f.category === category ? 12 : (related[category] || []).includes(f.category) ? 5 : 0;
      return n + (f.keywords || []).filter(function(k){ return k && context.includes(askCompact(k)); }).length * 4;
    }
    var questions = sources.faqs.slice().sort(function(a,b){return score(b)-score(a);}).filter(function(f){
      var key = askCompact(f.question);
      if (!key || used.has(key) || used.has(f.faqId)) return false;
      used.add(key);
      return true;
    }).slice(0,3);
    var cards = "";
    if (top && top.type !== "card" && !result.items.some(function(e){return e.type === "card";})) {
      var terms = askFold(message.question).split(" ").map(askStem).filter(function(t){
        return t.length >= 2 && !ASK_STOP[t] && !/경험|카드|공개|작성|추천|어떻게|활동|방법|관련|관심|회원|탈퇴/.test(t);
      });
      var matches = sources.cards.filter(isLibraryVisible).filter(function(c){
        var title = askCompact([c.title,c.category,(c.tags || []).join(" ")].join(" "));
        return terms.some(function(t){return title.includes(t);});
      }).slice(0,3);
      if (matches.length) cards = '<div class="pip-links"><strong>관련 경험카드</strong>' + matches.map(function(c){
        return '<a href="' + askHref("card",c.recordId) + '">' + esc(c.title) + ' ↗</a>';
      }).join("") + '</div>';
    }
    return cards + (questions.length ? '<div class="ask-questions pip-next"><strong>' + (top ? "이어서 물어보세요" : "다른 질문 보기") + '</strong>' + questions.map(function(f){
      return '<button type="button" data-ask-q="' + esc(f.question) + '">' + esc(f.question) + '<span aria-hidden="true">↗</span></button>';
    }).join("") + '</div>' : "");
  }

  function askRating(message) {
    return '<div class="pip-rate"><span>도움이 됐나요?</span>' + ["도움이 됐어요","아쉬워요"].map(function(label,i){
      return '<button type="button" data-pip-rate="' + i + '" aria-pressed="false">' + label + '</button>';
    }).join("") + '<div class="pip-reasons" hidden>' + ["정보 부족","부정확한 답변","어려운 설명","기타"].map(function(reason){
      return '<button type="button" data-pip-rate="' + esc(reason) + '">' + reason + '</button>';
    }).join("") + '</div><button type="button" hidden data-pip-share="' + esc(message.question) + '">관리자에게 의견 남기기 →</button></div>';
  }

  function askSuggestions(user) {
    var sources = askSources(user);
    var picks = [];
    function add(text) {
      if (!text || picks.length >= 4 || picks.indexOf(text) !== -1) return;
      if (searchAsk(text, user).items.length) picks.push(text);
    }
    ["경험카드는 어떻게 작성하나요?", "공개한 경험카드를 다시 비공개로 변경할 수 있나요?", "다른 학생의 경험카드를 저장할 수 있나요?"].forEach(function (text) {
      if (sources.faqs.some(function (item) { return item.question === text; })) add(text);
    });
    if (sources.cards.some(function (card) { return card.title === "행사 운영 노하우"; })) add("행사 운영 노하우가 궁금해요.");
    sources.cards.forEach(function (card) {
      if (card.title !== "행사 운영 노하우") add(card.title);
    });
    return picks;
  }

  function askMessages(conversation) {
    return conversation && Array.isArray(conversation.messages) ? conversation.messages : [];
  }

  function allAskMessages() {
    var list = [];
    state.asks.forEach(function (item) { askMessages(item).forEach(function (message) { list.push(message); }); });
    return list;
  }

  function myAsks() {
    var me = currentUser().authorId;
    return state.asks.filter(function (item) { return item && item.userId === me; })
      .sort(function (a, b) { return String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")); });
  }

  function askBubble(message, live, messages) {
    var result = searchAsk(message.question, currentUser());
    var anchor = message.messageId ? " id=\"ask-msg-" + esc(message.messageId) + "\"" : "";
    return "<div class=\"ask-turn\"" + anchor + "><div class=\"ask-user\"><p>" + esc(message.question) + "</p></div>" +
      "<div class=\"ask-pip-row\"><img src=\"assets/pip-stand.png\" alt=\"\"><div class=\"ask-pip-body\"" + (live ? " data-ask-status tabindex=\"-1\"" : "") + ">" +
      askAnswerHtml(message.question, result, message.sourceReferences) +
      (messages ? (result.items.length ? askRating(message) : "") + askNext(message, result, messages) : "") + "</div></div></div>";
  }

  function recentAskEntries(limit) {
    var rows = [];
    myAsks().forEach(function (item) {
      var messages = askMessages(item);
      messages.forEach(function (message, index) {
        rows.push({
          conversationId: item.conversationId,
          message: message,
          newest: index === messages.length - 1
        });
      });
    });
    rows.sort(function (a, b) {
      return String(b.message.createdAt || "").localeCompare(String(a.message.createdAt || ""));
    });
    return rows.slice(0, limit);
  }

  function renderAsk() {
    var thread = document.getElementById("ask-thread");
    var history = document.getElementById("ask-history");
    var side = document.getElementById("ask-side");
    var toggle = document.getElementById("ask-side-toggle");
    if (!thread || !history) return;
    if (side) side.classList.toggle("is-open", askUi.sideOpen === true);
    if (toggle) toggle.setAttribute("aria-expanded", askUi.sideOpen ? "true" : "false");
    if (askUi.draftOwner !== state.userId) {
      askUi.draftOwner = state.userId;
      askUi.draft = ""; askUi.unsaved = null;
      askUi.qaDraft = ""; askUi.privateDraft = false;
    }
    var mine = myAsks();
    var recent = recentAskEntries(4);
    history.innerHTML = recent.length ? recent.map(function (row) {
      var label = row.message.question || "질문";
      var current = askUi.activeId === row.conversationId && askUi.focusMessageId === row.message.messageId ? " aria-current=\"true\"" : "";
      var del = "<button type=\"button\" class=\"btn btn-line\" data-ask-delete=\"" + esc(row.message.messageId || "") + "\">삭제</button>";
      return "<div class=\"ask-history-row\"><button type=\"button\" class=\"btn btn-line ask-open\" data-ask-open=\"" + esc(row.conversationId) + "\" data-ask-jump=\"" + esc(row.message.messageId || "") + "\" title=\"" + esc(label) + "\"" + current + ">" + esc(label) + "</button>" + del + "</div>";
    }).join("") : "<p class=\"empty\">아직 질문 기록이 없습니다.</p>";
    var clearBtn = document.getElementById("ask-clear");
    if (clearBtn) clearBtn.hidden = !mine.length;
    var active = mine.filter(function (item) { return item.conversationId === askUi.activeId; })[0] || null;
    var notice = askUi.notice ? "<p class=\"form-alert\" role=\"status\">" + esc(askUi.notice) + "</p>" : "";
    if (!active && !askUi.unsaved) {
      var groups = askHomeGroups();
      var picked = groups.filter(function (group) { return group.id === askUi.homeCat; })[0];
      var chooser = picked
        ? '<p><button type="button" class="text-btn" data-ask-cat="">← 다른 주제</button></p><div class="ask-questions">' +
          picked.questions.map(function (text) {
            return "<button type=\"button\" data-ask-q=\"" + esc(text) + "\">" + esc(text) + "</button>";
          }).join("") + "</div>"
        : '<div class="ask-cats">' + groups.map(function (group) {
          return '<button type="button" data-ask-cat="' + esc(group.id) + '">' + esc(group.title) + "</button>";
        }).join("") + "</div>";
      thread.innerHTML = notice + "<div class=\"ask-hero\"><img class=\"ask-hero-pip\" src=\"assets/pip-stand.png\" alt=\"질문을 기다리는 PIP\">" +
        "<h1 class=\"script ask-title\" lang=\"en\">Ask me anything!</h1><p class=\"ask-ko\">안녕하세요! PIP입니다.</p>" +
        "<p>궁금한 점이 있나요? 우리가 함께 쌓아온 지식에서 답을 찾아볼게요.</p>" +
        "<p class=\"field-hint\">주제를 고르면 관련 질문이 나와요.</p>" + chooser + "</div>";
    } else {
      var bubbles = active ? askMessages(active).map(function (message, index, list) {
        return askBubble(message, askUi.justSent && !askUi.unsaved && index === list.length - 1, !askUi.unsaved && index === list.length - 1 ? list : null);
      }).join("") : "";
      if (askUi.unsaved) bubbles += askBubble(askUi.unsaved, true, (active ? askMessages(active) : []).concat(askUi.unsaved));
      thread.innerHTML = notice + bubbles;
    }
    var input = document.getElementById("ask-input");
    var send = document.getElementById("ask-send");
    if (input && (askUi.justSent || document.activeElement !== input)) input.value = askUi.draft || "";
    if (send && input) send.disabled = !input.value.trim();
    if (askUi.justSent) {
      var status = thread.querySelector("[data-ask-status]");
      if (status) { status.focus({preventScroll:true}); status.closest(".ask-turn").scrollIntoView({block:"nearest"}); }
      askUi.justSent = false;
    }
    var jump = askUi.focusMessageId;
    if (jump) {
      askUi.focusMessageId = "";
      var target = document.getElementById("ask-msg-" + jump);
      if (target) {
        target.classList.add("is-target");
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    var qaOn = askUi.tab === "qa";
    thread.hidden = qaOn;
    var compose = document.getElementById("ask-form");
    var askNote = document.querySelector("#view-ask .ask-note");
    if (compose) compose.hidden = qaOn;
    if (askNote) askNote.hidden = qaOn;
    if (toggle) toggle.hidden = qaOn;
    var qaBox = document.getElementById("ask-qa");
    if (qaBox) {
      qaBox.hidden = !qaOn;
      if (qaOn) qaBox.innerHTML = boardPanelHtml();
    }
    var chatTab = document.getElementById("ask-tab-chat");
    var qaTab = document.getElementById("ask-tab-qa");
    if (chatTab) chatTab.setAttribute("aria-selected", qaOn ? "false" : "true");
    if (qaTab) qaTab.setAttribute("aria-selected", qaOn ? "true" : "false");
  }

  function askHomeGroups() {
    var recommend = [
      "내 관심 분야와 관련된 경험카드가 있나요?",
      "참여할 만한 교내 활동은 어디서 찾나요?"
    ];
    return [
      { id: "card", title: "경험카드 작성", questions: ["경험카드는 어떻게 작성하나요?", "공개한 경험카드를 다시 비공개로 변경할 수 있나요?", "다른 학생의 경험카드를 저장할 수 있나요?"] },
      { id: "account", title: "계정 설정", questions: ["닉네임은 어떻게 바꾸나요?", "회원 탈퇴는 어떻게 하나요?"] },
      { id: "recommend", title: "추천 기능", questions: recommend }
    ];
  }

  function boardPanelHtml() {
    if (!cloud.on) return '<div class="flow-card"><p>Q&A는 서버에 연결된 계정에서 이용할 수 있어요.</p></div>';
    if (state.boardMode === "missing") return '<div class="flow-card"><p>Q&A 게시판은 서버 설정을 적용한 뒤에 열립니다. Supabase에서 04_update.sql을 실행해 주세요.</p></div>';
    if (state.boardMode !== "ok") return '<div class="flow-card"><p>Q&A를 불러오지 못했어요. 새로고침해 주세요.</p></div>';
    var list = boardPosts().map(function (post) {
      var tools = canDeleteQuestion(post) ? ' <button type="button" class="qa-del" data-board-delete="' + esc(post.id) + '">삭제</button>' : "";
      return boardPostHead(post, tools) + (boardAnswered(post) ? boardAnswerHtml(post) : '<p class="muted">답변 대기</p>') + "</article>";
    }).join("");
    var staffNote = isAdmin() ? '<p class="qa-staff-note">답변은 <a href="#/studio/board">PIP STUDIO → Q&A 답변</a>에서 달 수 있어요.</p>'
      : isSupervisor() ? '<p class="qa-staff-note">지도교수 계정은 보기만 할 수 있어요.</p>' : "";
    var compose = isStaff() ? "" :
      '<form id="board-form" class="qa-compose"><label>질문<textarea id="board-body" name="body" maxlength="2000">' + esc(askUi.qaDraft || "") + "</textarea></label>" +
      '<fieldset class="qa-visibility"><legend>공개 범위</legend>' +
      '<label><input type="radio" name="visibility" value="public"' + (askUi.privateDraft ? '' : ' checked') + '> 공개 <span class="muted">다른 학생도 질문과 답변을 볼 수 있어요</span></label>' +
      '<label><input type="radio" name="visibility" value="private"' + (askUi.privateDraft ? ' checked' : '') + '> 비공개 <span class="muted">나와 관리자만 볼 수 있어요</span></label></fieldset>' +
      '<button class="btn btn-blue" type="submit">질문 등록</button><p id="board-alert" class="form-alert" role="alert" hidden></p></form>';
    return '<div class="flow-card">' + staffNote + '<h2>Q&A</h2><p>챗봇이 답하기 어려운 질문을 남겨 주세요. 관리자가 답변합니다.</p>' +
      (list ? '<div class="qa-board-list">' + list + "</div>" : '<p class="empty">아직 질문이 없습니다.</p>') + compose + "</div>";
  }

  // 내 질문만 지울 수 있다. 관리자·지도교수에게는 버튼이 없다. (서버는 13_update.sql이 막는다)
  function canDeleteQuestion(post) {
    return !!(cloud.on && cloud.user && post && post.author_id === cloud.user.id && !isStaff());
  }
  function fetchBoard() {
    return cloud.client.from("qa_posts").select("*").order("created_at", { ascending: false }).then(function (res) {
      return res.error ? null : (res.data || []);
    }, function () { return null; });
  }
  // PIP STUDIO Q&A를 열 때 새 목록을 받는다(학생이 지운 질문이 빠지도록). 달라졌을 때만 다시 그린다.
  function refreshBoard() {
    if (!cloud.on || !cloud.user) return;
    fetchBoard().then(function (rows) {
      if (!rows || JSON.stringify(rows) === JSON.stringify(state.board)) return;
      state.board = rows;
      var route = parseRoute();
      if (route.view === "studio" && route.section === "board") renderStudio();
    });
  }
  // 사이트 안 확인 팝업 (흰 틀 + 베이지 상자)
  function confirmPopup(message, okLabel, onOk) {
    var old = document.getElementById("confirm-modal");
    if (old) old.remove();
    var opener = document.activeElement;
    var box = document.createElement("div");
    box.id = "confirm-modal";
    box.className = "modal";
    box.innerHTML = '<div class="modal-card confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-text"><div class="confirm-box">' +
      '<p id="confirm-text">' + esc(message) + '</p><div class="confirm-actions">' +
      '<button type="button" class="btn btn-line" data-confirm-no>취소</button>' +
      '<button type="button" class="btn btn-blue" data-confirm-yes>' + esc(okLabel) + "</button></div></div></div>";
    var no = box.querySelector("[data-confirm-no]");
    var yes = box.querySelector("[data-confirm-yes]");
    function close() {
      window.removeEventListener("hashchange", close);
      document.removeEventListener("keydown", onKey, true);
      box.remove();
      if (opener && document.body.contains(opener)) opener.focus();
    }
    function onKey(event) {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      else if (event.key === "Tab") { event.preventDefault(); (document.activeElement === no ? yes : no).focus(); }
    }
    no.addEventListener("click", close);
    yes.addEventListener("click", function () { close(); onOk(); });
    box.addEventListener("click", function (event) { if (event.target === box) close(); });
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("hashchange", close);
    document.body.appendChild(box);
    no.focus();
  }
  // 그사이 답변이 달렸을 수 있어, 새 목록을 받은 뒤에 어떤 말로 물을지 정한다.
  function askDeleteQuestion(button) {
    var id = button.getAttribute("data-board-delete");
    button.disabled = true;
    fetchBoard().then(function (rows) {
      button.disabled = false;
      if (rows) state.board = rows;
      var post = (state.board || []).filter(function (item) { return item.id === id; })[0];
      if (rows) render();
      if (!post || !canDeleteQuestion(post)) return;
      confirmPopup(boardAnswered(post) ? "관리자 답변도 함께 사라져요. 삭제할까요?" : "질문을 삭제할까요?", "삭제", function () { deleteQuestion(id); });
    });
  }
  function deleteQuestion(id) {
    cloud.client.from("qa_posts").delete().eq("id", id).select("id").then(function (res) {
      if (res.error) throw res.error;
      if (!res.data || !res.data.length) throw new Error("no_permission");
      state.board = (state.board || []).filter(function (post) { return post.id !== id; });
      render();
    }).catch(function () {
      pipToast("질문을 삭제하지 못했어요. 다시 시도해 주세요.");
    });
  }

  function submitBoard(form) {
    var body = String(form.elements.body.value || "").trim();
    var alertBox = document.getElementById("board-alert");
    function fail(text) {
      if (!alertBox) return;
      alertBox.hidden = false;
      alertBox.textContent = text;
    }
    if (!body) { fail("질문을 입력해 주세요."); return; }
    if (!cloud.on || !cloud.user) { fail("로그인 후 남길 수 있어요."); return; }
    if (isSupervisor()) { fail("지도교수 계정은 질문을 남길 수 없어요."); return; }
    var button = form.querySelector("button");
    if (button) button.disabled = true;
    var id = "B" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
    var isPublic = !(form.elements.visibility && form.elements.visibility.value === "private");
    var row = { id: id, body: body };
    if (!isPublic) row.is_public = false;
    cloud.client.from("qa_posts").insert(row).select("*").single().then(function (res) {
      if (res.error) throw res.error;
      state.board = [res.data].concat(state.board || []);
      askUi.qaDraft = ""; askUi.privateDraft = false;
      render();
    }).catch(function (err) {
      if (button) button.disabled = false;
      var missing = /qa_posts|schema cache|relation|PGRST/i.test(String(err && err.message || ""));
      if (/is_public/i.test(String(err && err.message || ""))) { fail("비공개 질문은 05_update.sql을 실행한 뒤에 쓸 수 있어요."); return; }
      fail(missing ? "Q&A 저장은 04_update.sql을 실행한 뒤에 할 수 있어요." : "질문을 남기지 못했어요. " + cloudErrorText(err));
    });
  }

  function submitAsk(text) {
    var question = String(text || "").trim();
    if (!question) return;
    var user = currentUser();
    var result = searchAsk(question, user);
    var now = new Date().toISOString();
    var refs = result.items.map(function (entry) { return { type: entry.type, id: entry.id }; });
    askUi.draft = "";
    askUi.unsaved = null;
    askUi.notice = "";
    function failSave() {
      askUi.unsaved = { question: question, createdAt: now, sourceReferences: refs };
      askUi.notice = "질문 기록은 저장하지 못했습니다.";
      askUi.justSent = true;
      render();
    }
    if (state.askMode !== "ok") return failSave();
    var existing = state.asks.filter(function (item) { return item.conversationId === askUi.activeId && item.userId === user.authorId; })[0];
    var snapshot = existing ? cloneRecord(existing) : null;
    var created = null;
    if (!existing) {
      created = {
        conversationId: nextSerial(state.asks, "conversationId", "AC"),
        userId: user.authorId,
        createdAt: now,
        updatedAt: now,
        messages: []
      };
      state.asks.push(created);
      existing = created;
    }
    var message = {
      messageId: nextSerial(allAskMessages(), "messageId", "AM"),
      question: question,
      sourceReferences: refs,
      createdAt: now
    };
    if (!existing.messages) existing.messages = [];
    existing.messages.push(message);
    existing.updatedAt = now;
    if (!persistNamed("askMode", KEYS.ask, state.asks)) {
      if (created) state.asks.pop();
      else restoreRecord(existing, snapshot);
      return failSave();
    }
    askUi.activeId = existing.conversationId;
    askUi.justSent = true;
    render();
  }

  function deleteAskMessage(messageId) {
    if (!messageId) return;
    if (!window.confirm("이 질문만 삭제할까요? 같은 대화의 다른 질문은 남습니다.")) return;
    var me = currentUser().authorId;
    var before = state.asks.map(cloneRecord);
    var goneId = "";
    var found = false;
    state.asks.forEach(function (item) {
      if (!item || item.userId !== me || found) return;
      var messages = askMessages(item);
      if (!messages.some(function (message) { return message.messageId === messageId; })) return;
      found = true;
      item.messages = messages.filter(function (message) { return message.messageId !== messageId; });
      if (!item.messages.length) goneId = item.conversationId;
    });
    if (goneId) state.asks = state.asks.filter(function (item) { return item.conversationId !== goneId; });
    if (!found) return;
    if (!persistNamed("askMode", KEYS.ask, state.asks)) {
      state.asks = before;
      askUi.notice = "질문을 삭제하지 못했습니다.";
    } else {
      if (goneId && askUi.activeId === goneId) askUi.activeId = "";
      if (askUi.focusMessageId === messageId) askUi.focusMessageId = "";
      askUi.notice = "";
    }
    render();
  }

  function deleteAllAsks() {
    if (!window.confirm("질문 기록을 모두 삭제할까요? 경험카드, 지식자료, Q&A 게시물은 삭제되지 않습니다.")) return;
    var me = currentUser().authorId;
    var before = state.asks.map(cloneRecord);
    state.asks = state.asks.filter(function (item) { return item.userId !== me; });
    if (!persistNamed("askMode", KEYS.ask, state.asks)) {
      state.asks = before;
      askUi.notice = "질문 기록을 삭제하지 못했습니다.";
    } else {
      askUi.activeId = "";
      askUi.unsaved = null;
      askUi.notice = "";
    }
    render();
  }

  function renderKnowledgeRead(route) {
    var root = document.getElementById("knowledge-root");
    if (!root) return;
    var id = decodeURIComponent(route.path.split("/")[2] || "");
    var item = askSources(currentUser()).knowledge.filter(function (row) { return row.knowledgeId === id; })[0];
    if (!item) {
      root.innerHTML = "<a class=\"back-link\" href=\"#/ask\">← ASK PIP</a><div class=\"paper-doc\"><h1>이 지식자료는 열려 있지 않습니다.</h1><p>공개되지 않았거나 지금 계정으로 열람할 수 없습니다. 열람 범위는 교육용 모의 권한입니다.</p></div>";
      return;
    }
    var sourceBits = [item.sourceTitle, item.sourceOrganization].filter(Boolean);
    var url = validLink(item.sourceUrl) ? "<p><a href=\"" + esc(item.sourceUrl) + "\" rel=\"noopener noreferrer\">" + esc(item.sourceUrl) + "</a></p>" : "";
    root.innerHTML = "<a class=\"back-link\" href=\"#/ask\">← ASK PIP</a><article class=\"paper-doc\"><p class=\"kicker\">지식자료 · " + esc(item.knowledgeId) + "</p><h1>" + esc(item.title) + "</h1>" +
      "<p class=\"exp-meta\">" + esc(item.knowledgeType || "") + " · " + esc(item.category || "") + " · 최종 확인 " + esc(item.lastVerifiedAt ? formatDate(item.lastVerifiedAt) : "없음") + "</p>" +
      (item.summary ? "<h2>핵심 요약</h2><p class=\"ask-copy\">" + esc(item.summary) + "</p>" : "") +
      "<h2>상세 내용</h2><p class=\"ask-copy\">" + esc(item.content || "") + "</p>" +
      "<h2>출처</h2><p>" + esc(sourceBits.join(" · ") || "출처 이름이 없습니다.") + "</p>" + url +
      (item.sourceVerificationMethod ? "<p class=\"ask-copy\">" + esc(item.sourceVerificationMethod) + "</p>" : "") +
      "<p class=\"field-hint\">읽기 전용입니다. 첨부파일은 이 화면에서 공개하지 않습니다.</p></article>";
  }

  function canConvertAnswer(question, answer) {
    return !!(question && answer && question.publicationStatus === "published" && answer.publicationStatus === "published" && question.knowledgeReuseConsent === true && answer.knowledgeReuseConsent === true && answer.verificationStatus === "verified");
  }

  function findLinkedKnowledge(questionId, answerId) {
    return state.knowledge.filter(function (item) {
      return item && !item.archived && item.sourceQuestionId === questionId && item.sourceAnswerId === answerId;
    })[0] || null;
  }

  function knowledgeConvertButton(question, answer) {
    if (!canConvertAnswer(question, answer)) return "";
    var linked = findLinkedKnowledge(question.questionId, answer.answerId);
    if (linked) return "<a class=\"btn btn-line\" href=\"#/studio/knowledge/edit?id=" + esc(linked.knowledgeId) + "\">등록된 지식자료 보기</a>";
    return "<a class=\"btn btn-blue\" href=\"#/studio/knowledge/new?question=" + esc(question.questionId) + "&answer=" + esc(answer.answerId) + "\">지식자료로 등록하기</a>";
  }

  function knowledgeStatusLabel(item) {
    if (item.archived) return "보관";
    if (item.publicationStatus === "draft") return "임시저장";
    if (item.publicationStatus === "withdrawn" || item.verificationStatus === "needs_review") return "공개 중단";
    if (item.visibility === "internal") return "내부 보관";
    if (knowledgeIsPublic(item)) return item.visibility === "club" ? "동아리 공개" : "학과 공개";
    return "비공개";
  }

  function knowledgeStudioHtml(route) {
    if (route.path === "/studio/knowledge/edit") return knowledgeFormHtml(route);
    return knowledgeListHtml(route.params);
  }

  function knowledgeListHtml(params) {
    var q = (params.get("q") || "").trim().toLowerCase();
    var cat = params.get("cat") || "";
    var vis = params.get("vis") || "";
    var sort = params.get("sort") || "new";
    var items = state.knowledge.filter(function (item) { return item && !item.archived; });
    var stats = [
      ["전체 지식자료", items.length],
      ["공개 자료", items.filter(knowledgeIsPublic).length],
      ["비공개 자료", items.filter(function (item) { return !knowledgeIsPublic(item); }).length],
      ["갱신 필요 자료", items.filter(knowledgeNeedsRefresh).length]
    ];
    var rows = items.filter(function (item) {
      if (cat && item.category !== cat) return false;
      if (vis === "public" && !knowledgeIsPublic(item)) return false;
      if (vis === "private" && knowledgeIsPublic(item)) return false;
      if (vis === "refresh" && !knowledgeNeedsRefresh(item)) return false;
      if (!q) return true;
      return (item.title + " " + item.summary + " " + item.content + " " + (item.tags || []).join(" ")).toLowerCase().indexOf(q) !== -1;
    }).sort(function (a, b) {
      var left = String(a.updatedAt || "");
      var right = String(b.updatedAt || "");
      return sort === "old" ? left.localeCompare(right) : right.localeCompare(left);
    });
    var list = rows.map(function (item) {
      return "<article class=\"qa-row\"><div><a href=\"#/studio/knowledge/edit?id=" + esc(item.knowledgeId) + "\"><strong>" + esc(item.title) + "</strong></a>" +
        '<p><span class="status-badge">' + esc(knowledgeStatusLabel(item)) + "</span> " + esc(item.category) + " · " + esc(item.knowledgeType) +
        (knowledgeNeedsRefresh(item) ? ' <span class="status-badge is-warn">갱신 필요</span>' : "") + "</p>" +
        "<p class=\"exp-meta\">" + esc(item.knowledgeId) + " · " + esc(item.createdBy) + " · 확인 " + esc(item.lastVerifiedAt ? formatDate(item.lastVerifiedAt) : "없음") + "</p></div>" +
        "<a class=\"btn btn-line\" href=\"#/studio/knowledge/edit?id=" + esc(item.knowledgeId) + "\">관리</a></article>";
    }).join("") || "<div class=\"archive-empty\"><p>등록된 지식자료가 없습니다.</p></div>";
    return "<header class=\"studio-block\"><h1>자료 관리</h1><p>학생에게 필요한 지식자료의 공개 상태를 관리합니다.</p></header>" +
      "<div class=\"stat-grid\">" + stats.map(function (item) { return "<article class=\"stat-card\"><h2>" + item[0] + "</h2><p>" + item[1] + "</p></article>"; }).join("") + "</div>" +
      "<form id=\"knowledge-search\" class=\"studio-filters\"><label>검색<input name=\"q\" type=\"search\" value=\"" + esc(params.get("q") || "") + "\" placeholder=\"제목, 내용, 태그\"></label>" +
      "<label>카테고리<select name=\"cat\"><option value=\"\">전체</option>" + QA_CATEGORIES.map(function (name) { return "<option" + (cat === name ? " selected" : "") + ">" + esc(name) + "</option>"; }).join("") + "</select></label>" +
      "<label>공개 상태<select name=\"vis\"><option value=\"\">전체</option><option value=\"public\"" + (vis === "public" ? " selected" : "") + ">공개</option><option value=\"private\"" + (vis === "private" ? " selected" : "") + ">비공개</option><option value=\"refresh\"" + (vis === "refresh" ? " selected" : "") + ">갱신 필요</option></select></label>" +
      "<label>정렬<select name=\"sort\"><option value=\"new\">최신 수정순</option><option value=\"old\"" + (sort === "old" ? " selected" : "") + ">오래된순</option></select></label>" +
      "<button class=\"btn btn-yellow\" type=\"submit\">검색</button></form><div class=\"qa-board\">" + list + "</div>";
  }

  function blankKnowledge() {
    return {
      knowledgeId: "", title: "", category: QA_CATEGORIES[0], knowledgeType: KNOWLEDGE_TYPES[0], departmentName: "",
      relatedQuestions: [], summary: "", content: "", tags: [], sourceTitle: "", sourceOrganization: "", sourceUrl: "",
      sourceVerificationMethod: "", sourceQuestionId: "", sourceAnswerId: "", attachments: [],
      createdBy: currentUser().authorId, createdAt: "", updatedBy: "", updatedAt: "", lastVerifiedAt: "", lastVerifiedBy: "",
      nextReviewAt: "", visibility: "internal", groupId: "", verificationStatus: "unverified", publicationStatus: "draft",
      accuracyConfirmed: false, sourceConfirmed: false, rightsConfirmed: false, authorityConfirmed: false, archived: false
    };
  }

  function knowledgeFormHtml(route) {
    var editing = route.path === "/studio/knowledge/edit" ? state.knowledge.filter(function (item) { return item.knowledgeId === (route.params.get("id") || ""); })[0] : null;
    if (route.path === "/studio/knowledge/edit" && !editing) return "<article class=\"review-card\"><h1>지식자료를 찾지 못했습니다.</h1></article>";
    var item = editing ? cloneRecord(editing) : blankKnowledge();
    var fromQuestion = findQuestion(route.params.get("question") || "");
    var fromAnswer = findAnswer(route.params.get("answer") || "");
    var notice = "";
    if (!editing && fromQuestion && fromAnswer) {
      if (!canConvertAnswer(fromQuestion, fromAnswer)) {
        notice = "<p class=\"form-alert\">검토 완료, 공개, 활용 동의가 모두 있는 답변만 지식자료로 불러올 수 있습니다. 채택만으로는 불러오지 않습니다.</p>";
      } else if (findLinkedKnowledge(fromQuestion.questionId, fromAnswer.answerId)) {
        var linked = findLinkedKnowledge(fromQuestion.questionId, fromAnswer.answerId);
        return "<a class=\"back-link\" href=\"#/studio/knowledge\">← 지식자료</a><article class=\"review-card\"><h1>이미 등록된 자료입니다.</h1><p>같은 질문과 답변으로 지식자료를 다시 만들지 않습니다.</p><a class=\"btn btn-blue\" href=\"#/studio/knowledge/edit?id=" + esc(linked.knowledgeId) + "\">" + esc(linked.knowledgeId) + " 열기</a></article>";
      } else {
        item.title = fromQuestion.title;
        item.category = QA_CATEGORIES.indexOf(fromQuestion.category) === -1 ? "기타" : fromQuestion.category;
        item.knowledgeType = "검토된 Q&A 답변";
        item.relatedQuestions = [fromQuestion.title];
        item.content = fromAnswer.content;
        item.sourceQuestionId = fromQuestion.questionId;
        item.sourceAnswerId = fromAnswer.answerId;
        item.sourceOrganization = "Q&A " + fromQuestion.questionId + " / " + fromAnswer.answerId;
        notice = "<p class=\"studio-notice\">질문과 답변을 초안으로 불러왔습니다. 요약과 출처를 확인한 뒤 등록해 주세요. 자동으로 공개되지 않습니다.</p>";
      }
    }
    function selected(list, value) {
      return list.map(function (name) { return "<option" + (name === value ? " selected" : "") + ">" + esc(name) + "</option>"; }).join("");
    }
    var groups = state.clubs.filter(function (club) { return club && club.status === "active"; }).map(function (club) {
      return { id: club.clubId, name: club.name };
    });
    return "<a class=\"back-link\" href=\"#/studio/knowledge\">← 지식자료</a>" + notice +
      "<form id=\"knowledge-form\" class=\"flow-card\" data-id=\"" + esc(item.knowledgeId) + "\" data-question=\"" + esc(item.sourceQuestionId) + "\" data-answer=\"" + esc(item.sourceAnswerId) + "\">" +
      "<p id=\"knowledge-alert\" class=\"form-alert\" role=\"alert\" hidden></p><h2>기본정보</h2>" +
      "<label>자료 제목 <span class=\"req\">필수</span><input name=\"title\" maxlength=\"160\" value=\"" + esc(item.title) + "\"></label>" +
      "<label>카테고리 <span class=\"req\">필수</span><select name=\"category\">" + selected(QA_CATEGORIES, item.category) + "</select></label>" +
      "<label>자료 유형 <span class=\"req\">필수</span><select name=\"knowledgeType\">" + selected(KNOWLEDGE_TYPES, item.knowledgeType) + "</select></label>" +
      "<label>담당 부서 또는 관련 동아리<input name=\"departmentName\" maxlength=\"80\" value=\"" + esc(item.departmentName || "") + "\"></label>" +
      "<label>등록 담당자<input value=\"" + esc(item.createdBy || currentUser().authorId) + "\" readonly></label>" +
      "<h2>지식 내용</h2><label>관련 질문<textarea name=\"relatedQuestions\" maxlength=\"1000\">" + esc((item.relatedQuestions || []).join("\n")) + "</textarea></label>" +
      "<label>핵심 요약<textarea name=\"summary\" maxlength=\"1000\">" + esc(item.summary || "") + "</textarea></label>" +
      "<label>상세 내용 <span class=\"req\">필수</span><textarea name=\"content\" maxlength=\"4000\">" + esc(item.content || "") + "</textarea></label>" +
      "<label>관련 검색 태그<input name=\"tags\" maxlength=\"200\" value=\"" + esc((item.tags || []).join(", ")) + "\" placeholder=\"쉼표로 구분\"></label>" +
      "<h2>출처 정보</h2><label>원본 자료명<input name=\"sourceTitle\" maxlength=\"160\" value=\"" + esc(item.sourceTitle || "") + "\"></label>" +
      "<label>출처 기관 또는 작성 주체<input name=\"sourceOrganization\" maxlength=\"160\" value=\"" + esc(item.sourceOrganization || "") + "\"></label>" +
      "<label>관련 외부 링크<input name=\"sourceUrl\" type=\"url\" maxlength=\"300\" value=\"" + esc(item.sourceUrl || "") + "\" placeholder=\"https://\"></label>" +
      "<label>출처 확인 방법<textarea name=\"sourceVerificationMethod\" maxlength=\"500\">" + esc(item.sourceVerificationMethod || "") + "</textarea></label>" +
      "<p class=\"field-hint\">첨부파일은 지식자료를 공개해도 자동으로 공개되지 않습니다.</p>" + filePickHtml("files") + existingFilesHtml(item.attachments) +
      "<div data-file-share hidden><label class=\"check\"><input type=\"checkbox\" name=\"fileShared\"><span>원본 파일을 공개합니다.</span></label></div>" +
      "<div data-file-rights hidden><label class=\"check\"><input type=\"checkbox\" name=\"fileRights\"><span>원본 파일의 개인정보 및 저작권을 확인했습니다.</span></label></div>" +
      "<h2>정보 관리</h2><p class=\"exp-meta\">최초 등록 " + esc(item.createdAt ? formatDate(item.createdAt) : "저장 전") + " · 최종 수정 " + esc(item.updatedAt ? formatDate(item.updatedAt) : "저장 전") + " · 최종 확인 " + esc(item.lastVerifiedAt ? formatDate(item.lastVerifiedAt) : "없음") + "</p>" +
      "<label>다음 확인 예정일<input name=\"nextReviewAt\" type=\"date\" value=\"" + esc(item.nextReviewAt ? String(item.nextReviewAt).slice(0, 10) : "") + "\"></label>" +
      "<label>확인 담당자<input value=\"" + esc(item.lastVerifiedBy || "") + "\" readonly></label>" +
      "<h2>공개 설정</h2><div class=\"choice-list\">" +
      "<label><input type=\"radio\" name=\"visibility\" value=\"internal\"" + (item.visibility !== "club" && item.visibility !== "department" ? " checked" : "") + "><span>관리자 내부 보관</span></label>" +
      "<label><input type=\"radio\" name=\"visibility\" value=\"club\"" + (item.visibility === "club" ? " checked" : "") + "><span>특정 동아리</span></label>" +
      "<label><input type=\"radio\" name=\"visibility\" value=\"department\"" + (item.visibility === "department" ? " checked" : "") + "><span>행정학과 전체</span></label></div>" +
      "<label>동아리<select name=\"groupId\"><option value=\"\">선택</option>" + groups.map(function (group) {
        return "<option value=\"" + esc(group.id) + "\"" + (item.groupId === group.id ? " selected" : "") + ">" + esc(group.name) + "</option>";
      }).join("") + "</select></label>" +
      "<label class=\"check\"><input type=\"checkbox\" name=\"accuracy\"" + (item.accuracyConfirmed ? " checked" : "") + "><span>정보의 정확성을 확인했습니다.</span></label>" +
      "<label class=\"check\"><input type=\"checkbox\" name=\"source\"" + (item.sourceConfirmed ? " checked" : "") + "><span>자료 출처를 확인했습니다.</span></label>" +
      "<label class=\"check\"><input type=\"checkbox\" name=\"rights\"" + (item.rightsConfirmed ? " checked" : "") + "><span>개인정보 및 저작권을 확인했습니다.</span></label>" +
      "<label class=\"check\"><input type=\"checkbox\" name=\"authority\"" + (item.authorityConfirmed ? " checked" : "") + "><span>해당 자료를 공개할 권한이 있음을 확인했습니다.</span></label>" +
      "<div class=\"archive-actions\"><a class=\"btn btn-line\" href=\"#/studio/knowledge\">취소</a>" +
      "<button type=\"button\" class=\"btn btn-line\" data-kn=\"draft\">임시저장</button>" +
      "<button type=\"button\" class=\"btn btn-line\" data-kn=\"internal\">내부 보관</button>" +
      "<button type=\"button\" class=\"btn btn-blue\" data-kn=\"publish\" disabled>공개 등록</button>" +
      (editing ? "<button type=\"button\" class=\"btn btn-line\" data-kn=\"unpublish\">공개 중단</button><button type=\"button\" class=\"btn btn-line\" data-kn=\"recheck\">재검토</button><button type=\"button\" class=\"btn btn-line\" data-kn=\"verify-date\">최종 확인일 갱신</button><button type=\"button\" class=\"btn btn-line\" data-kn=\"archive\">보관 처리</button>" : "") +
      "</div></form>";
  }

  function syncKnowledgeForm() {
    var form = document.getElementById("knowledge-form");
    if (!form) return;
    syncQaConditional(form);
    var publish = form.querySelector("[data-kn=publish]");
    if (!publish) return;
    var vis = form.querySelector("input[name=visibility]:checked");
    var names = ["accuracy", "source", "rights", "authority"];
    var checks = names.every(function (name) { return form.elements[name] && form.elements[name].checked; });
    var sourceOk = ["sourceTitle", "sourceOrganization", "sourceUrl", "sourceVerificationMethod"].some(function (name) {
      return form.elements[name] && form.elements[name].value.trim();
    });
    var ready = form.elements.title.value.trim() && form.elements.content.value.trim() && vis && vis.value !== "internal" && checks && sourceOk;
    if (vis && vis.value === "club" && !form.elements.groupId.value) ready = false;
    publish.disabled = !ready;
  }

  function readKnowledgeForm(form, current) {
    var vis = form.querySelector("input[name=visibility]:checked");
    var now = new Date().toISOString();
    var record = current || blankKnowledge();
    record.title = form.elements.title.value.trim();
    record.category = form.elements.category.value;
    record.knowledgeType = form.elements.knowledgeType.value;
    record.departmentName = form.elements.departmentName.value.trim();
    record.relatedQuestions = form.elements.relatedQuestions.value.split(/\n|,/).map(function (line) { return line.trim(); }).filter(Boolean).slice(0, 12);
    record.summary = form.elements.summary.value.trim();
    record.content = form.elements.content.value.trim();
    record.tags = form.elements.tags.value.split(",").map(function (tag) { return tag.trim(); }).filter(Boolean).slice(0, 8);
    record.sourceTitle = form.elements.sourceTitle.value.trim();
    record.sourceOrganization = form.elements.sourceOrganization.value.trim();
    record.sourceUrl = form.elements.sourceUrl.value.trim();
    record.sourceVerificationMethod = form.elements.sourceVerificationMethod.value.trim();
    record.nextReviewAt = form.elements.nextReviewAt.value;
    record.visibility = vis ? vis.value : "internal";
    record.groupId = record.visibility === "club" ? form.elements.groupId.value : "";
    record.accuracyConfirmed = form.elements.accuracy.checked === true;
    record.sourceConfirmed = form.elements.source.checked === true;
    record.rightsConfirmed = form.elements.rights.checked === true;
    record.authorityConfirmed = form.elements.authority.checked === true;
    record.sourceQuestionId = form.getAttribute("data-question") || "";
    record.sourceAnswerId = form.getAttribute("data-answer") || "";
    record.updatedBy = currentUser().authorId;
    record.updatedAt = now;
    if (!record.createdAt) record.createdAt = now;
    if (!record.createdBy) record.createdBy = currentUser().authorId;
    return record;
  }

  function saveKnowledge(action) {
    if (!isAdmin()) return;
    var form = document.getElementById("knowledge-form");
    var alertBox = document.getElementById("knowledge-alert");
    function fail(message) {
      if (alertBox) { alertBox.hidden = false; alertBox.textContent = message; }
      return;
    }
    if (!form || state.knowledgeMode !== "ok" || state.logsMode !== "ok") return fail("저장소를 사용할 수 없어 처리하지 않았습니다.");
    var existing = form.getAttribute("data-id") ? state.knowledge.filter(function (item) { return item.knowledgeId === form.getAttribute("data-id"); })[0] : null;
    var before = existing ? cloneRecord(existing) : null;
    var record = readKnowledgeForm(form, existing ? cloneRecord(existing) : blankKnowledge());
    if ((action === "draft" || action === "internal") && !record.title && !record.content) return fail("제목이나 내용을 입력해 주세요.");
    if (action === "publish" || action === "republish") {
      if (!record.title || !record.content) return fail("제목과 상세 내용을 입력해 주세요.");
      if (record.visibility === "internal") return fail("공개 범위가 내부 보관입니다. 동아리 또는 학과 전체를 선택해 주세요.");
      if (record.visibility === "club" && !record.groupId) return fail("공개할 동아리를 선택해 주세요.");
      if (!(record.accuracyConfirmed && record.sourceConfirmed && record.rightsConfirmed && record.authorityConfirmed)) return fail("공개 확인 항목을 모두 체크해 주세요.");
      if (!(record.sourceTitle || record.sourceOrganization || record.sourceUrl || record.sourceVerificationMethod)) return fail("출처를 확인하지 않으면 공개 등록할 수 없습니다.");
      if (record.sourceUrl && !validLink(record.sourceUrl)) return fail("외부 링크는 http 또는 https 주소만 남길 수 있습니다.");
    }
    if (record.sourceQuestionId && record.sourceAnswerId) {
      var duplicate = findLinkedKnowledge(record.sourceQuestionId, record.sourceAnswerId);
      if (duplicate && duplicate.knowledgeId !== record.knowledgeId) return fail("같은 질문과 답변으로 등록된 지식자료가 있습니다.");
      var question = findQuestion(record.sourceQuestionId);
      var answer = findAnswer(record.sourceAnswerId);
      if (action === "publish" && !canConvertAnswer(question, answer)) return fail("원본 질문과 답변의 공개, 동의, 검토 상태가 공개 조건을 충족하지 않습니다.");
    }
    var bodyChanged = before && [before.title, before.content, before.summary, before.sourceTitle, before.sourceOrganization, before.sourceUrl, before.sourceVerificationMethod].join("\u001f") !== [record.title, record.content, record.summary, record.sourceTitle, record.sourceOrganization, record.sourceUrl, record.sourceVerificationMethod].join("\u001f");
    if (action === "verify-date") {
      if (!before) return fail("저장된 자료만 확인일을 갱신할 수 있습니다.");
      if (bodyChanged) return fail("내용이 바뀌었습니다. 확인일만 갱신할 수 없습니다.");
      record = before;
      record.lastVerifiedAt = new Date().toISOString();
      record.lastVerifiedBy = currentUser().authorId;
      record.updatedAt = record.lastVerifiedAt;
      record.updatedBy = currentUser().authorId;
    } else if (action === "draft") {
      record.publicationStatus = "draft";
      record.verificationStatus = "unverified";
    } else if (action === "internal") {
      record.publicationStatus = "published";
      record.visibility = "internal";
      record.verificationStatus = "unverified";
    } else if (action === "publish" || action === "republish") {
      record.publicationStatus = "published";
      record.verificationStatus = "verified";
      record.lastVerifiedAt = new Date().toISOString();
      record.lastVerifiedBy = currentUser().authorId;
    } else if (action === "unpublish" || action === "recheck") {
      if (!before) return fail("저장된 자료만 처리할 수 있습니다.");
      record.publicationStatus = "withdrawn";
      record.verificationStatus = action === "recheck" ? "needs_review" : record.verificationStatus;
    } else if (action === "archive") {
      if (!before) return fail("저장된 자료만 보관할 수 있습니다.");
      record.archived = true;
      record.publicationStatus = "withdrawn";
    } else return fail("처리할 수 없는 요청입니다.");
    if (bodyChanged && action !== "publish" && action !== "republish" && action !== "verify-date") {
      if (before && before.publicationStatus === "published") record.publicationStatus = "withdrawn";
      record.verificationStatus = "needs_review";
      record.accuracyConfirmed = false;
      record.sourceConfirmed = false;
      record.rightsConfirmed = false;
      record.authorityConfirmed = false;
    }
    var created = !existing;
    if (!record.knowledgeId) record.knowledgeId = nextSerial(state.knowledge, "knowledgeId", "K");
    if (created) state.knowledge.push(record);
    else restoreRecord(existing, record);
    if (!persistNamed("knowledgeMode", KEYS.knowledge, state.knowledge)) {
      if (created) state.knowledge.pop();
      else restoreRecord(existing, before);
      return fail("저장하지 못했습니다. 지식자료는 등록되지 않았습니다.");
    }
    var labels = { draft: "지식자료 임시저장", internal: "지식자료 내부 보관", publish: "지식자료 공개", republish: "지식자료 재공개", unpublish: "지식자료 공개 중단", recheck: "지식자료 재검토", "verify-date": "지식자료 확인일 갱신", archive: "지식자료 보관" };
    if (!logQa(labels[action] || "지식자료 수정", "knowledge", record.knowledgeId, before ? before.publicationStatus : "", record.publicationStatus, "")) {
      if (created) state.knowledge.pop();
      else restoreRecord(existing, before);
      persistNamed("knowledgeMode", KEYS.knowledge, state.knowledge);
      return fail("운영기록 저장에 실패해 지식자료도 되돌렸습니다.");
    }
    studioNotice = "지식자료를 저장했습니다.";
    location.hash = "#/studio/knowledge/edit?id=" + record.knowledgeId;
  }

  function faqStudioHtml(route) {
    if (route.path === "/studio/faq/new" || route.path === "/studio/faq/edit") return faqFormHtml(route);
    return faqListHtml(route.params);
  }

  function faqListHtml(params) {
    var q = (params.get("q") || "").trim().toLowerCase();
    var cat = params.get("cat") || "";
    var rows = state.faqs.filter(function (item) { return item && !item.archived; }).filter(function (item) {
      if (cat && item.category !== cat) return false;
      if (!q) return true;
      return (item.question + " " + item.answer).toLowerCase().indexOf(q) !== -1;
    }).sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); });
    var list = rows.map(function (item) {
      return "<article class=\"qa-row\"><div><a href=\"#/studio/faq/edit?id=" + esc(item.faqId) + "\"><strong>" + esc(item.question) + "</strong></a>" +
        "<p class=\"exp-meta\">" + esc(item.category) + " · " + (item.publicationStatus === "published" ? "공개" : "비공개") + " · 순서 " + esc(String(item.order || "")) + " · " + esc(formatDate(item.updatedAt)) + "</p></div>" +
        "<a class=\"btn btn-line\" href=\"#/studio/faq/edit?id=" + esc(item.faqId) + "\">관리</a></article>";
    }).join("") || "<p class=\"empty\">표시할 FAQ가 없습니다.</p>";
    return "<header class=\"studio-block\"><h1>FAQ 관리</h1><p>학생용 이용 안내를 등록하고 수정합니다. 모의 권한입니다.</p><a class=\"btn btn-blue\" href=\"#/studio/faq/new\">+ 새 FAQ</a></header>" +
      "<form id=\"faq-admin-search\" class=\"archive-tools\"><label>검색<input name=\"q\" type=\"search\" value=\"" + esc(params.get("q") || "") + "\"></label>" +
      "<label>카테고리<select name=\"cat\"><option value=\"\">전체</option>" + FAQ_CATEGORIES.map(function (name) { return "<option" + (cat === name ? " selected" : "") + ">" + esc(name) + "</option>"; }).join("") + "</select></label>" +
      "<button class=\"btn btn-yellow\" type=\"submit\">검색</button></form><div class=\"qa-board\">" + list + "</div>";
  }

  function faqFormHtml(route) {
    var editing = route.path === "/studio/faq/edit" ? state.faqs.filter(function (item) { return item.faqId === (route.params.get("id") || ""); })[0] : null;
    if (route.path === "/studio/faq/edit" && !editing) return "<article class=\"review-card\"><h1>FAQ를 찾지 못했습니다.</h1></article>";
    var item = editing || { faqId: "", question: "", answer: "", category: FAQ_CATEGORIES[0], keywords: [], order: state.faqs.length + 1, publicationStatus: "published" };
    return "<a class=\"back-link\" href=\"#/studio/faq\">← FAQ 관리</a><form id=\"faq-admin-form\" class=\"flow-card\" data-id=\"" + esc(item.faqId) + "\">" +
      "<p id=\"faq-admin-alert\" class=\"form-alert\" role=\"alert\" hidden></p>" +
      "<label>질문 <span class=\"req\">필수</span><input name=\"question\" maxlength=\"200\" value=\"" + esc(item.question) + "\"></label>" +
      "<label>답변 <span class=\"req\">필수</span><textarea name=\"answer\" maxlength=\"2000\">" + esc(item.answer) + "</textarea></label>" +
      "<label>카테고리 <span class=\"req\">필수</span><select name=\"category\">" + FAQ_CATEGORIES.map(function (name) { return "<option" + (name === item.category ? " selected" : "") + ">" + esc(name) + "</option>"; }).join("") + "</select></label>" +
      "<label>검색 키워드<input name=\"keywords\" maxlength=\"200\" value=\"" + esc((item.keywords || []).join(", ")) + "\"></label>" +
      "<label>표시 순서<input name=\"order\" type=\"text\" inputmode=\"numeric\" value=\"" + esc(String(item.order || 1)) + "\"></label>" +
      "<label class=\"check\"><input type=\"checkbox\" name=\"published\"" + (item.publicationStatus === "published" ? " checked" : "") + "><span>학생용 FAQ에 공개</span></label>" +
      "<div class=\"archive-actions\"><a class=\"btn btn-line\" href=\"#/studio/faq\">취소</a>" +
      "<button type=\"button\" class=\"btn btn-blue\" data-faq-admin=\"save\">저장</button>" +
      (editing ? "<button type=\"button\" class=\"btn btn-line\" data-faq-admin=\"archive\" data-id=\"" + esc(item.faqId) + "\">보관</button>" : "") +
      "</div></form>";
  }

  function saveFaqAdmin(action, id) {
    if (!isAdmin()) return;
    var alertBox = document.getElementById("faq-admin-alert");
    function fail(message) { if (alertBox) { alertBox.hidden = false; alertBox.textContent = message; } }
    if (state.faqMode !== "ok" || state.logsMode !== "ok") return fail("저장소를 사용할 수 없어 처리하지 않았습니다.");
    var form = document.getElementById("faq-admin-form");
    var existing = state.faqs.filter(function (item) { return item.faqId === ((form && form.getAttribute("data-id")) || id); })[0];
    var before = existing ? cloneRecord(existing) : null;
    if (action === "archive") {
      if (!existing) return fail("보관할 FAQ가 없습니다.");
      if (!window.confirm("이 FAQ를 보관할까요? 학생 화면에서 빠집니다.")) return;
      existing.archived = true;
      existing.publicationStatus = "hidden";
      existing.updatedAt = new Date().toISOString();
    } else {
      if (!form) return;
      var question = form.elements.question.value.trim();
      var answer = form.elements.answer.value.trim();
      if (!question || !answer) return fail("질문과 답변을 입력해 주세요.");
      var now = new Date().toISOString();
      var record = existing || { faqId: nextSerial(state.faqs, "faqId", "FAQ"), createdBy: currentUser().authorId, createdAt: now, archived: false };
      record.question = question;
      record.answer = answer;
      record.category = form.elements.category.value;
      record.keywords = form.elements.keywords.value.split(",").map(function (word) { return word.trim(); }).filter(Boolean).slice(0, 8);
      record.order = parseInt(form.elements.order.value, 10) || 1;
      record.publicationStatus = form.elements.published.checked ? "published" : "hidden";
      record.updatedAt = now;
      if (!existing) state.faqs.push(record);
    }
    var saved = existing || state.faqs[state.faqs.length - 1];
    if (!persistNamed("faqMode", KEYS.faq, state.faqs)) {
      if (!before && saved) state.faqs.pop();
      else if (before) restoreRecord(existing, before);
      return fail("저장하지 못했습니다. FAQ는 바뀌지 않았습니다.");
    }
    if (!logQa(action === "archive" ? "FAQ 보관" : (before ? "FAQ 수정" : "FAQ 등록"), "faq", saved.faqId, before ? before.publicationStatus : "", saved.publicationStatus, "")) {
      if (!before) state.faqs.pop();
      else restoreRecord(existing, before);
      persistNamed("faqMode", KEYS.faq, state.faqs);
      return fail("운영기록 저장에 실패해 FAQ도 되돌렸습니다.");
    }
    studioNotice = "FAQ를 저장했습니다.";
    location.hash = "#/studio/faq";
  }

  function render() {
    var route = parseRoute();
    if (route.view === "faq" || route.view === "qa") {
      location.hash = "#/ask";
      return;
    }
    if (route.view === "clubs") {
      location.hash = "#/";
      return;
    }
    var gate = gateRoute(route);
    if (gate.redirect && gate.redirect !== (location.hash || "#/")) {
      location.hash = gate.redirect;
      return;
    }
    if (gate.route) route = gate.route;
    var cardRecord = cardRouteRecord(route);
    if (cardRecord) { showCardRoute(cardRecord); return; }
    paintView(route);
    if (openCardId && !document.getElementById("card-modal").hidden) {
      var openRecord = findRecord(openCardId);
      if (openRecord && (canView(openRecord, currentUser()) || (openCardTools && staffPeek(openRecord)))) fillCardModal(openRecord);
      else closePreview();
    }
    if (state.focusOnRender) {
      var view = document.getElementById("view-" + route.view);
      var heading = view ? view.querySelector("h1") : null;
      if (heading) {
        if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
        heading.focus();
      }
      state.focusOnRender = false;
    }
  }

  function paintView(route) {
    document.body.classList.remove("is-studio");
    activateView(route.view);
    updateNav(route.nav);
    updateUserUi();
    // 홈 탭 제목은 index.html의 <title>과 같은 전체 이름을 쓴다.
    document.title = route.view === "home" ? "가천대학교 행정학과 동아리 경험 기록 서비스 P∞INFINITE" : route.title + " · P∞INFINITE";
    if (route.view === "home") renderHome();
    if (route.view === "recommend") renderRecommend();
    if (route.view === "record") renderRecord();
    if (route.view === "auth") renderAuth(route);
    if (route.view === "clubs") renderClubs(route);
    if (route.view === "faculty") renderFaculty();
    if (route.view === "profile") renderProfile();
    if (route.view === "library") renderLibrary();
    if (route.view === "results") renderResults(route.params);
    if (route.view === "detail") renderDetail(route.path);
    if (route.view === "archive") renderArchive(route.params);
    if (route.view === "trace") renderTrace(route.params);
    if (route.view === "passport") renderPassport(route.params);
    if (route.view === "studio") renderStudio();
    if (route.view === "once") renderOnce();
    if (route.view === "faq") renderFaq(route.params);
    if (route.view === "qa") renderQa(route);
    if (route.view === "ask") renderAsk();
    if (route.view === "knowledge") renderKnowledgeRead(route);
    shownView = route.view;
  }

  function cardRouteRecord(route) {
    if (route.view !== "detail") return null;
    var id = decodeURIComponent(route.path.split("/")[2] || "");
    var record = /^X[0-9A-Za-z]+$/.test(id) ? findRecord(id) : null;
    if (!record || !isClubActivityRecord(record)) return null;
    return canView(record, currentUser()) || staffPeek(record) ? record : null;
  }

  // #/card/… 주소: 별도 페이지 대신 라이브러리와 같은 팝업을 띄운다.
  function showCardRoute(record) {
    var user = currentUser();
    var mine = !!user.authorId && record.authorId === user.authorId;
    cardFallback = !user.authorId ? "#/" : (mine && user.role === "student" ? "#/archive" : "#/library/search");
    // 앱 안에서 넘어왔으면 보던 화면을 그대로 두고, 주소로 바로 들어왔으면 뒤에 화면을 하나 그린다.
    if (cardReturn && shownView && shownView !== "detail") updateUserUi();
    else paintView(parseRoute(cardFallback));
    document.title = "경험카드 · P∞INFINITE";
    state.focusOnRender = false;
    var modal = document.getElementById("card-modal");
    if (openCardId === record.recordId && !modal.hidden) fillCardModal(record);
    else openCardModal(record.recordId, true);
  }

  function setUser(id) {
    loginAs(id, "#/");
    return;
    state.userId = id;
    onceSavedId = null;
    onceRouteKey = "";
    qaUi.editAnswer = "";
    qaUi.editComment = "";
    qaUi.busy = false;
    askUi.activeId = "";
    askUi.focusMessageId = "";
    askUi.unsaved = null;
    askUi.draft = "";
    askUi.notice = "";
    askUi.sideOpen = false;
    if (state.sessionMode === "ok") {
      if (!safeSet(KEYS.session, JSON.stringify({ authorId: id }))) {
        state.sessionMode = "unavailable";
        showBanner();
      }
    }
    closeMenus();
    render();
  }

  function toggleBookmark(id) {
    if (needLogin()) return;
    if (isAdmin()) { window.alert("관리자 계정은 경험카드를 저장할 수 없어요."); return; }
    if (state.bookmarksMode === "corrupt") {
      showBanner();
      return;
    }
    var me = currentUser().authorId;
    var exists = isBookmarked(id);
    var before = state.bookmarks.slice();
    if (exists) {
      state.bookmarks = state.bookmarks.filter(function (item) {
        return !(item.recordId === id && item.authorId === me);
      });
    } else {
      var record = findRecord(id);
      if (!record || !canView(record, currentUser())) return;
      state.bookmarks.push({ recordId: id, authorId: me, savedAt: new Date().toISOString() });
    }
    if (cloud.on) { cloudToggleBookmark(id, !exists, before); render(); return; }
    if (state.bookmarksMode === "ok") {
      if (!safeSet(KEYS.bookmarks, JSON.stringify(state.bookmarks))) {
        state.bookmarks = before;
        state.bookmarksMode = "unavailable";
        showBanner();
      }
    }
    render();
  }

  function clearInvalid(form) {
    form.querySelectorAll(".is-invalid").forEach(function (el) { el.classList.remove("is-invalid"); });
  }

  function bind() {
    bindMembership();
    document.getElementById("profile-btn").addEventListener("click", function () {
      var menu = document.getElementById("profile-menu");
      var open = menu.hidden;
      menu.hidden = !open;
      this.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        document.getElementById("site-nav").classList.remove("is-open");
        document.getElementById("nav-toggle").setAttribute("aria-expanded", "false");
      }
    });

    document.getElementById("nav-toggle").addEventListener("click", function () {
      var nav = document.getElementById("site-nav");
      var open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      this.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        document.getElementById("profile-menu").hidden = true;
        document.getElementById("profile-btn").setAttribute("aria-expanded", "false");
      }
    });

    document.getElementById("studio-nav-toggle").addEventListener("click", function () {
      var side = document.getElementById("studio-side");
      var open = !side.classList.contains("is-open");
      side.classList.toggle("is-open", open);
      this.setAttribute("aria-expanded", open ? "true" : "false");
    });

    var studioUserBtn = document.getElementById("studio-user-btn");
    if (studioUserBtn) studioUserBtn.addEventListener("click", function () {
      var menu = document.getElementById("studio-user-menu");
      var open = menu.hidden;
      menu.hidden = !open;
      this.setAttribute("aria-expanded", open ? "true" : "false");
    });

    var studioMain = document.getElementById("studio-main");
    studioMain.addEventListener("submit", function (event) {
      if (event.target.id === "review-form" || event.target.id === "qa-admin-search" || event.target.id === "knowledge-search" || event.target.id === "faq-admin-search") event.preventDefault();
      if (event.target.id === "qa-admin-search") {
        var params = parseRoute().params;
        var next = new URLSearchParams();
        var text = document.getElementById("qa-admin-q").value.trim();
        var category = document.getElementById("qa-admin-cat").value;
        if (text) next.set("q", text);
        if (category) next.set("cat", category);
        var qs = next.toString();
        location.hash = "#/studio/qa" + (qs ? "?" + qs : "");
      }
      if (event.target.id === "knowledge-search" || event.target.id === "faq-admin-search") {
        var box = event.target;
        var query = new URLSearchParams();
        ["q", "cat", "vis", "type", "sort"].forEach(function (name) {
          var field = box.elements[name];
          if (field && field.value && field.value !== "new") query.set(name, field.value);
        });
        var base = event.target.id === "knowledge-search" ? "#/studio/knowledge" : "#/studio/faq";
        var text = query.toString();
        location.hash = base + (text ? "?" + text : "");
      }
    });
    studioMain.addEventListener("input", function (event) {
      var knForm = event.target.closest("#knowledge-form");
      if (!knForm) return;
      var sensitive = { title: true, content: true, summary: true, sourceTitle: true, sourceOrganization: true, sourceUrl: true, sourceVerificationMethod: true };
      if (knForm.getAttribute("data-id") && sensitive[event.target.name]) {
        ["accuracy", "source", "rights", "authority"].forEach(function (name) {
          if (knForm.elements[name]) knForm.elements[name].checked = false;
        });
      }
      syncKnowledgeForm();
    });
    studioMain.addEventListener("click", function (event) {
      var clearFiles = event.target.closest("[data-clear-files]");
      if (clearFiles) {
        var pickedForm = clearFiles.closest("form");
        if (pickedForm && pickedForm.elements.files) {
          pickedForm.elements.files.value = "";
          if (pickedForm.elements.fileShared) pickedForm.elements.fileShared.checked = false;
          if (pickedForm.elements.fileRights) pickedForm.elements.fileRights.checked = false;
          syncQaConditional(pickedForm);
          syncKnowledgeForm();
        }
        return;
      }
      var kn = event.target.closest("[data-kn]");
      if (kn && !kn.disabled) {
        saveKnowledge(kn.getAttribute("data-kn"));
        return;
      }
      var faqBtn = event.target.closest("[data-faq-admin]");
      if (faqBtn && !faqBtn.disabled) {
        saveFaqAdmin(faqBtn.getAttribute("data-faq-admin"), faqBtn.getAttribute("data-id") || "");
      }
    });
    studioMain.addEventListener("change", function (event) {
      if (event.target.closest("#knowledge-form")) {
        if (event.target.name === "files") {
          var knForm = document.getElementById("knowledge-form");
          if (knForm.elements.fileShared) knForm.elements.fileShared.checked = false;
          if (knForm.elements.fileRights) knForm.elements.fileRights.checked = false;
        }
        syncKnowledgeForm();
      }
      var form = document.getElementById("review-form");
      var approve = document.getElementById("review-approve");
      if (!form || !approve || !form.contains(event.target)) return;
      var names = ["consent", "rights", "source", "fit"];
      approve.disabled = names.some(function (name) { return !form.elements[name].checked; });
    });
    studioMain.addEventListener("input", function (event) {
      if (event.target.id !== "review-q") return;
      var rows = document.getElementById("review-rows");
      var table = document.getElementById("review-table");
      if (!rows || !table) return;
      rows.innerHTML = reviewRowsMarkup(table.getAttribute("data-tab"), event.target.value);
    });
    studioMain.addEventListener("click", function (event) {
      var qaButton = event.target.closest("[data-qa-admin]");
      if (qaButton && !qaButton.disabled) {
        commitQaAdmin(qaButton.getAttribute("data-qa-admin"), qaButton.getAttribute("data-id"));
        return;
      }
      var button = event.target.closest("[data-admin-action]");
      if (!button || button.disabled) return;
      var result = commitAdmin(button.getAttribute("data-id"), button.getAttribute("data-admin-action"));
      if (!result.ok) {
        var status = document.getElementById("review-status");
        if (status) status.textContent = result.message;
        return;
      }
      studioNotice = result.message;
      var next = "#/studio/review?tab=" + result.tab;
      if ((location.hash || "") === next) render();
      else location.hash = next;
    });

    document.getElementById("filter-cat").addEventListener("change", function () {
      location.hash = libraryQuery(parseRoute().params, { cat: this.value ? [this.value] : [] });
    });
    // 동아리 활동 ›: 동아리 목록만 펼치고 접는다.
    document.getElementById("side-clubs").addEventListener("click", function (event) {
      if (!event.target.closest("#side-club-toggle")) return;
      event.stopPropagation();
      sideClubsOpen = !sideClubsOpen;
      renderResults(parseRoute().params);
      document.getElementById("side-club-toggle").focus();
    });
    // 좁은 화면: 라이브러리 사이드바 접고 펼치기
    document.getElementById("side-open").addEventListener("click", function () {
      var open = document.getElementById("lib-side").classList.toggle("is-open");
      this.setAttribute("aria-expanded", open ? "true" : "false");
    });

    document.addEventListener("click", function (event) {
      var stopButton = event.target.closest("[data-unpublish]");
      if (stopButton) { unpublishRecord(stopButton.getAttribute("data-unpublish")); return; }
      var studioTileButton = event.target.closest("[data-studio-tile]");
      if (studioTileButton) { studioTile = studioTileButton.getAttribute("data-studio-tile"); renderStudio(); return; }
      var noticeAction = event.target.closest("[data-notice-action]");
      if (noticeAction) {
        commitNoticeReview(noticeAction.getAttribute("data-id"), noticeAction.getAttribute("data-notice-action"));
        return;
      }
      var profile = document.querySelector(".profile");
      if (!profile.contains(event.target)) {
        document.getElementById("profile-menu").hidden = true;
        document.getElementById("profile-btn").setAttribute("aria-expanded", "false");
      }
      var studioProfile = document.querySelector(".studio-profile");
      if (studioProfile && !studioProfile.contains(event.target)) {
        document.getElementById("studio-user-menu").hidden = true;
        document.getElementById("studio-user-btn").setAttribute("aria-expanded", "false");
      }
      // 경험카드 아무 곳이나 누르면 카드 전체 내용(상세)으로 이동. 버튼·링크는 각자 동작.
      // V5: 경험카드를 누르면 팝업으로 전체 내용을 보여 주고, 닫으면 보던 화면(홈·라이브러리)에 그대로 남는다.
      // MY ARCHIVE: 카드 제목을 누르면 라이브러리와 같은 팝업 (주소는 그대로)
      var archiveTitle = event.target.closest('#archive-root a.exp-title[href^="#/card/"]');
      if (archiveTitle) {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openCardModal(decodeURIComponent(archiveTitle.getAttribute("href").slice(7)), true);
        return;
      }
      var cardBox = event.target.closest("[data-card-link]");
      var onTitle = event.target.closest(".exp-title");
      if (cardBox && (onTitle || !event.target.closest("a, button, input, select, textarea, label"))) {
        if (onTitle && (event.metaKey || event.ctrlKey || event.shiftKey)) return;
        event.preventDefault();
        openCardModal(cardBox.getAttribute("data-card-link"));
        return;
      }
      var download = event.target.closest("[data-download-file]");
      if (download) {
        var fileRecord = findRecord(download.getAttribute("data-record"));
        if (!currentUser().authorId) { needLogin(); return; }
        if (canDownloadFiles(fileRecord)) openStoredFile(fileRecord.recordId, download.getAttribute("data-download-file"), download.closest("#card-modal") ? "modal-file-status" : "passport-file-status");
        return;
      }
      var bookmark = event.target.closest("[data-bookmark]");
      if (bookmark) toggleBookmark(bookmark.getAttribute("data-bookmark"));
      var reaction=event.target.closest("[data-reaction]");if(reaction)toggleReaction(reaction.getAttribute("data-reaction"));
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenus();
    });

    document.getElementById("site-nav").addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenus();
    });

    // V4: LIBRARY 드롭다운 (너울 / WHY NOT / 행아웃)
    var libBtn = document.getElementById("nav-library-btn");
    var libMenu = document.getElementById("nav-library-menu");
    libBtn.addEventListener("click", function () {
      var open = libMenu.hidden;
      libMenu.hidden = !open;
      libBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    libBtn.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      libMenu.hidden = false;
      libBtn.setAttribute("aria-expanded", "true");
      var first = libMenu.querySelector("a");
      if (first) first.focus();
    });
    libMenu.addEventListener("keydown", function (event) {
      var links = Array.prototype.slice.call(libMenu.querySelectorAll("a, button")).filter(function (el) { return !el.closest("[hidden]"); });
      var index = links.indexOf(document.activeElement);
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        var next = event.key === "ArrowDown" ? Math.min(links.length - 1, index + 1) : Math.max(0, index - 1);
        links[next].focus();
      }
      if (event.key === "Escape") {
        closeLibraryMenu();
        libBtn.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (!document.getElementById("nav-library").contains(event.target)) closeLibraryMenu();
    });

    document.getElementById("library-search").addEventListener("submit", function (event) {
      event.preventDefault();
      var q = new FormData(event.target).get("q");
      location.hash = "#/library/search" + (String(q || "").trim() ? "?q=" + encodeURIComponent(String(q).trim()) : "");
    });

    document.getElementById("result-search").addEventListener("submit", function (event) {
      event.preventDefault();
      var route = parseRoute();
      var params = new URLSearchParams(route.params);
      var q = document.getElementById("result-q").value.trim();
      if (q) params.set("q", q);
      else params.delete("q");
      params.delete("page");
      var qs = params.toString();
      location.hash = "#/library/search" + (qs ? "?" + qs : "");
    });

    document.getElementById("result-sort").addEventListener("change", function () {
      var route = parseRoute();
      var next = libraryQuery(route.params, { sort: this.value === "old" ? "old" : "" });
      if ((location.hash || "") === next) render();
      else location.hash = next;
    });

    document.getElementById("view-grid").addEventListener("click", function () {
      state.listMode = "grid";
      render();
    });
    document.getElementById("view-list").addEventListener("click", function () {
      state.listMode = "list";
      render();
    });

    function goArchive(next) {
      if ((location.hash || "") === next) render();
      else location.hash = next;
    }

    document.getElementById("qa-root").addEventListener("submit", function (event) {
      if (event.target.id !== "qa-search") return;
      event.preventDefault();
      var route = parseRoute();
      var sort = document.getElementById("qa-sort").value;
      location.hash = qaQuery(route.params, {
        q: document.getElementById("qa-q").value.trim(),
        sort: sort === "new" ? "" : sort
      });
    });
    document.getElementById("qa-root").addEventListener("change", function (event) {
      if (event.target.id === "qa-sort") {
        var route = parseRoute();
        location.hash = qaQuery(route.params, { sort: event.target.value === "new" ? "" : event.target.value });
        return;
      }
      var form = event.target.closest("form");
      if (!form) return;
      if (event.target.name === "files") {
        if (form.elements.fileShared) form.elements.fileShared.checked = false;
        if (form.elements.fileRights) form.elements.fileRights.checked = false;
      }
      syncQaConditional(form);
    });
    document.getElementById("qa-root").addEventListener("click", function (event) {
      var fileBtn = event.target.closest("[data-qa-file]");
      if (fileBtn) {
        openQaFile(fileBtn.getAttribute("data-parent"), fileBtn.getAttribute("data-qa-file"));
        return;
      }
      var action = event.target.closest("[data-qa-action]");
      if (!action) return;
      var name = action.getAttribute("data-qa-action");
      var id = action.getAttribute("data-id") || "";
      if (name === "draft" || name === "publish") saveQuestion(name);
      else if (name === "answer") saveAnswer();
      else if (name === "update-answer") updateAnswer(id);
      else if (name === "comment") saveComment(id, "");
      else if (name === "edit-comment") { qaUi.editComment = id; render(); }
      else if (name === "save-comment") {
        var savedComment = state.comments.filter(function (item) { return item.commentId === id; })[0];
        saveComment(savedComment ? savedComment.answerId : "", id);
      }
      else if (name === "accept") setAcceptance(id, true);
      else if (name === "unaccept") setAcceptance(id, false);
      else if (name === "edit-answer") { qaUi.editAnswer = id; render(); }
      else if (name === "delete-question") removeQuestion(id);
      else if (name === "delete-answer") removeAnswer(id);
      else if (name === "drop-consent") setAnswerConsent(id, false);
      else if (name === "give-consent") setAnswerConsent(id, true);
      else if (name === "request-review") requestAnswerReview(id);
    });
    document.getElementById("qa-root").addEventListener("input", function (event) {
      var form = event.target.closest("form");
      if (!form) return;
      if (event.target.name === "link") {
        if (form.elements.linkShared) form.elements.linkShared.checked = false;
        if (form.elements.linkRights) form.elements.linkRights.checked = false;
      }
      if (event.target.name === "files") {
        if (form.elements.fileShared) form.elements.fileShared.checked = false;
        if (form.elements.fileRights) form.elements.fileRights.checked = false;
      }
      syncQaConditional(form);
    });
    document.getElementById("qa-root").addEventListener("click", function (event) {
      var clearFiles = event.target.closest("[data-clear-files]");
      if (clearFiles) {
        var pickedForm = clearFiles.closest("form");
        if (pickedForm && pickedForm.elements.files) {
          pickedForm.elements.files.value = "";
          if (pickedForm.elements.fileShared) pickedForm.elements.fileShared.checked = false;
          if (pickedForm.elements.fileRights) pickedForm.elements.fileRights.checked = false;
          syncQaConditional(pickedForm);
        }
        return;
      }
      var removeBtn = event.target.closest("[data-remove-existing]");
      if (!removeBtn) return;
      var row = removeBtn.closest("[data-existing]");
      if (!row) return;
      var box = row.querySelector("[data-remove-file]");
      if (box) box.checked = true;
      var share = row.querySelector("[data-existing-share]");
      if (share) share.checked = false;
      row.hidden = true;
    });

    var faqSearch = document.getElementById("faq-search");
    if (faqSearch) faqSearch.addEventListener("submit", function (event) {
      event.preventDefault();
      var route = parseRoute();
      var q = document.getElementById("faq-q").value.trim();
      var params = new URLSearchParams();
      if (route.params.get("cat")) params.set("cat", route.params.get("cat"));
      if (q) params.set("q", q);
      var qs = params.toString();
      location.hash = "#/faq" + (qs ? "?" + qs : "");
    });
    var faqList = document.getElementById("faq-list");
    if (faqList) faqList.addEventListener("click", function (event) {
      var button = event.target.closest(".faq-q");
      if (!button) return;
      var panel = document.getElementById(button.getAttribute("aria-controls"));
      if (!panel) return;
      var open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", open ? "false" : "true");
      panel.hidden = open;
    });

    var askForm = document.getElementById("ask-form");
    var askInput = document.getElementById("ask-input");
    if (askForm) askForm.addEventListener("submit", function (event) {
      event.preventDefault();
      submitAsk(askInput.value);
    });
    if (askInput) {
      askInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          submitAsk(askInput.value);
        }
      });
      askInput.addEventListener("input", function () {
        askUi.draft = askInput.value;
        var send = document.getElementById("ask-send");
        if (send) send.disabled = !askInput.value.trim();
      });
    }
    var askSideToggle = document.getElementById("ask-side-toggle");
    if (askSideToggle) askSideToggle.addEventListener("click", function () {
      askUi.sideOpen = !askUi.sideOpen;
      render();
    });
    var askNew = document.getElementById("ask-new");
    if (askNew) askNew.addEventListener("click", function () {
      askUi.activeId = "";
      askUi.focusMessageId = "";
      askUi.unsaved = null;
      askUi.draft = "";
      askUi.notice = "";
      askUi.justSent = false;
      askUi.homeCat = "";
      askUi.tab = "chat";
      render();
    });
    var askClear = document.getElementById("ask-clear");
    if (askClear) askClear.addEventListener("click", deleteAllAsks);
    var askView = document.getElementById("view-ask");
    if (askView) askView.addEventListener("click", function (event) {
      var remove = event.target.closest && event.target.closest("[data-board-delete]");
      if (remove) askDeleteQuestion(remove);
    });
    if (askView) askView.addEventListener("submit", function (event) {
      if (event.target && event.target.id === "board-form") {
        event.preventDefault();
        submitBoard(event.target);
      }
    });
    if (askView) askView.addEventListener("input", function(event){
      if (event.target.id === "board-body") askUi.qaDraft = event.target.value;
      if (event.target.name === "visibility") askUi.privateDraft = event.target.value === "private";
    });
    if (askView) askView.addEventListener("click", function (event) {
      var tabBtn = event.target.closest("[data-ask-tab]");
      if (tabBtn) {
        askUi.tab = tabBtn.getAttribute("data-ask-tab") || "chat";
        render();
        return;
      }
      var catBtn = event.target.closest("[data-ask-cat]");
      if (catBtn) {
        askUi.homeCat = catBtn.getAttribute("data-ask-cat") || "";
        render();
        return;
      }
      var rating = event.target.closest("[data-pip-rate]");
      if (rating) {
        var box = rating.closest(".pip-rate");
        var value = rating.dataset.pipRate;
        var positive = value === "0";
        box.querySelectorAll("[data-pip-rate]").forEach(function(btn){
          btn.setAttribute("aria-pressed", String(btn === rating || (!positive && btn.dataset.pipRate === "1")));
        });
        box.querySelector(".pip-reasons").hidden = positive;
        box.querySelector("[data-pip-share]").hidden = value === "1";
        box.dataset.choice = positive ? "도움" : value;
        box.querySelector("span").textContent = value === "1" ? "어떤 점이 아쉬웠나요?" : "선택한 의견은 Q&A에서 등록해 주세요.";
        return;
      }
      var share = event.target.closest("[data-pip-share]");
      var leave = share || event.target.closest("[data-qa-leave]");
      if (leave) {
        var draft = share ? "[PIP 평가 · " + share.closest(".pip-rate").dataset.choice + "] " + share.dataset.pipShare : leave.dataset.qaLeave;
        if (draft.length > 2000) { window.alert("질문이 길어 의견에 앞부분만 담았어요. 등록 전 확인해 주세요."); draft = draft.slice(0,1999) + "…"; }
        if (askUi.qaDraft && askUi.qaDraft !== draft && !window.confirm("작성 중인 Q&A 초안을 바꿀까요?")) return;
        askUi.qaDraft = draft;
        askUi.privateDraft = true;
        askUi.tab = "qa";
        render();
        var boardBox = document.getElementById("board-body");
        if (boardBox) boardBox.focus();
        return;
      }
      var suggest = event.target.closest("[data-ask-q]");
      if (suggest) {
        submitAsk(suggest.getAttribute("data-ask-q"));
        return;
      }
      var openBtn = event.target.closest("[data-ask-open]");
      if (openBtn) {
        askUi.activeId = openBtn.getAttribute("data-ask-open");
        askUi.focusMessageId = openBtn.getAttribute("data-ask-jump") || "";
        askUi.unsaved = null;
        askUi.notice = "";
        askUi.sideOpen = false;
        render();
        return;
      }
      var deleteBtn = event.target.closest("[data-ask-delete]");
      if (deleteBtn) deleteAskMessage(deleteBtn.getAttribute("data-ask-delete"));
    });

    document.getElementById("archive-search").addEventListener("submit", function (event) {
      event.preventDefault();
      var route = parseRoute();
      goArchive(archiveQuery(route.params, { q: document.getElementById("archive-q").value.trim() }));
    });
    // V5: 검색 버튼 없이 입력하는 대로 걸러진다. 주소만 바꾸고(포커스 유지) 다시 그린다.
    var archiveTimer = 0;
    document.getElementById("archive-q").addEventListener("input", function () {
      var input = this;
      clearTimeout(archiveTimer);
      archiveTimer = setTimeout(function () {
        var next = archiveQuery(parseRoute().params, { q: input.value.trim() });
        try { history.replaceState(null, "", next); } catch (e) { location.hash = next; return; }
        render();
      }, 250);
    });
    document.getElementById("archive-cat").addEventListener("change", function () {
      var route = parseRoute();
      goArchive(archiveQuery(route.params, { cat: this.value }));
    });
    document.getElementById("archive-sort").addEventListener("change", function () {
      var route = parseRoute();
      goArchive(archiveQuery(route.params, { sort: this.value === "new" ? "" : this.value }));
    });

    document.getElementById("once-draft").addEventListener("click", function () {
      saveOnce(document.getElementById("once-form"), "draft");
    });

    document.getElementById("activity-template").addEventListener("input", function (event) {
      if (event.target.hasAttribute("data-form-key")) event.target.classList.remove("is-invalid");
    });
    document.getElementById("once-form").addEventListener("submit", function (event) {
      event.preventDefault();
      saveOnce(event.target, "next");
    });

    document.getElementById("once-form").addEventListener("change", function (event) {
      if (event.target.name === "groupChoice" || event.target.name === "category") syncOnceChoices(this);
    });
    document.getElementById("once-form").elements.year.addEventListener("input", function () { syncYearHint(this, false); });
    document.getElementById("once-form").elements.year.addEventListener("blur", function () { syncYearHint(this, true); });    bindOnceDrop();

    document.getElementById("once-form").addEventListener("click", function (event) {
      var drop = event.target.closest("[data-drop-file]");
      var dropNew = event.target.closest("[data-drop-new]");
      var open = event.target.closest("[data-open-file]");
      var route = parseRoute();
      var id = route.params.get("id") || "";
      if (drop) {
        onceRemoved.push(drop.getAttribute("data-drop-file"));
        onceDropError([]);
        renderOnceFiles(findRecord(id));
      }
      if (dropNew) {
        oncePicked.splice(Number(dropNew.getAttribute("data-drop-new")), 1);
        onceDropError([]);
        renderOnceFiles(onceRecord());
      }
      if (open && id) openStoredFile(id, open.getAttribute("data-open-file"));
    });

    document.getElementById("trace-root").addEventListener("click", function (event) {
      var saveBtn = event.target.closest("#trace-save");
      var previewBtn = event.target.closest("#trace-preview");
      var nextBtn = event.target.closest("#trace-next");
      var retryButton = event.target.closest("[data-pip-retry]");
      if (retryButton) {
        event.preventDefault();
        var retry = pipRetries[retryButton.getAttribute("data-pip-retry")];
        if (retry) retry();
        return;
      }
      if (event.target.closest("#trace-add-problem")) { event.preventDefault(); addProblem(); return; }
      var askButton = event.target.closest("[data-pip-ask]");
      if (askButton) { event.preventDefault(); pipAsk(askButton); return; }
      var polishButton = event.target.closest("[data-pip-polish]");
      if (polishButton) { event.preventDefault(); pipPolish(polishButton); return; }
      var applyButton = event.target.closest("[data-polish-apply]");
      if (applyButton) { event.preventDefault(); closePolish(applyButton, true); return; }
      var keepButton = event.target.closest("[data-polish-keep]");
      if (keepButton) { event.preventDefault(); closePolish(keepButton, false); return; }
      var kqRemove = event.target.closest("[data-kq-remove]");
      if (kqRemove) {
        event.preventDefault();
        var kqBox = kqRemove.closest(".kq");
        kqBox.parentNode.removeChild(kqBox);
        var editor = document.getElementById("trace-kq");
        if (!editor.querySelector(".kq")) editor.innerHTML = "";
        return;
      }
      var removeButton = event.target.closest("[data-remove-problem]");
      if (removeButton) { event.preventDefault(); removeProblem(removeButton); return; }
      if (saveBtn) {
        event.preventDefault();
        commitTrace();
        return;
      }
      if (previewBtn) {
        event.preventDefault();
        openPreview();
        return;
      }
      if (nextBtn) {
        event.preventDefault();
        var nextForm = document.getElementById("trace-form");
        if (!nextForm) return;
        var nextId = nextForm.getAttribute("data-id");
        if (traceComplete(traceFields(nextForm)) && commitTrace()) location.hash = "#/passport?id=" + nextId;
        return;
      }
      var back = event.target.closest("#trace-back");
      var link = event.target.closest("a[href]");
      if (!back && !link) return;
      var form = document.getElementById("trace-form");
      var record = form ? findRecord(form.getAttribute("data-id")) : null;
      var target = back && record ? onceHref(record) : (link ? link.getAttribute("href") : "");
      if (!target || target.charAt(0) !== "#") return;
      if (link && target.indexOf("#/once") !== 0 && target.indexOf("#/passport") !== 0) return;
      event.preventDefault();
      if (traceDirty()) openLeave(target);
      else location.hash = target;
    });

    document.getElementById("trace-root").addEventListener("input", function (event) {
      // 사람이 고친 칸은 PIP 표시(노란 바탕·안내·미리보기)를 지운다.
      event.target.classList.remove("is-ai-filled");
      var field = event.target.closest(".t-field");
      if (field) Array.prototype.forEach.call(field.querySelectorAll(".pip-miss, .polish-card, .pip-loading-fail"), function (el) { el.parentNode.removeChild(el); });
      var typedSection = event.target.closest ? event.target.closest("section[data-section]") : null;
      var shortHint = typedSection && typedSection.querySelector(".pip-short-hint");
      if (shortHint && sectionChars(typedSection) >= SHORT_MIN) shortHint.parentNode.removeChild(shortHint);
      syncTraceRequired(document.getElementById("trace-form"));
    });
    document.getElementById("trace-root").addEventListener("focusin", function (event) {
      var el = event.target;
      if (!el.matches || !el.matches('input[type="text"], textarea') || !el.form) return;
      var section = el.closest("section[data-section]");
      if (!section) return;
      var now = section.getAttribute("data-section");
      var prev = el.form.getAttribute("data-last-section");
      el.form.setAttribute("data-last-section", now);
      if (prev && prev !== now) maybeShortHint(el.form.querySelector('section[data-section="' + prev + '"]'));
    });
    document.getElementById("trace-root").addEventListener("submit", function (event) {
      if (!event.target || event.target.id !== "trace-form") return;
      event.preventDefault();
    });

    // 홈 검색창: 라이브러리 검색 결과로. 비로그인은 로그인 뒤 이 주소로 돌아온다.
    document.getElementById("home-search").addEventListener("submit", function (event) {
      event.preventDefault();
      location.hash = libraryQuery(new URLSearchParams(), { q: document.getElementById("home-q").value.trim() });
    });

    document.getElementById("recommend-root").addEventListener("click", function (event) {
      var chip = event.target.closest("[data-interest]");
      if (chip) { toggleInterest(chip.getAttribute("data-interest")); return; }
      if (event.target.closest("[data-interest-reset]")) { interestNow = null; writeInterests(null); renderRecommend(); }
    });

    document.getElementById("card-modal-close").addEventListener("click", dismissCard);
    bindWind();
    document.getElementById("archive-root").addEventListener("click", function (event) {
      var windSave = event.target.closest("[data-wind-save]");
      if (windSave && toggleWindSaved(windSave.getAttribute("data-wind-save"))) render();
    });
    document.getElementById("card-modal").addEventListener("click", function (event) {
      if (event.target.id === "card-modal") dismissCard();
    });
    document.getElementById("leave-cancel").addEventListener("click", closeLeave);
    document.getElementById("saved-modal-ok").addEventListener("click", closeSavedPopup);
    document.getElementById("leave-discard").addEventListener("click", function () {
      var target = leaveTarget;
      closeLeave();
      if (target) location.hash = target;
    });
    document.getElementById("leave-save").addEventListener("click", function () {
      var target = leaveTarget;
      if (!commitTrace()) return;
      closeLeave();
      if (target) location.hash = target;
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (closeWindZoom()) return;
      dismissCard();
      closeLeave();
    });

    document.getElementById("passport-root").addEventListener("change", function (event) {
      var form = document.getElementById("passport-form");
      if (!form || !form.contains(event.target)) return;
      if (event.target.name === "visibility") {
        var next = passportChoice(form);
        var prev = form.getAttribute("data-scope") || "private";
        if (next !== prev && next !== "private") {
          form.elements.shareConsent.checked = false;
          form.elements.rightsConfirmed.checked = false;
        }
        form.setAttribute("data-scope", next);
      }
      syncPassport(form);
    });

    document.getElementById("passport-root").addEventListener("click", function (event) {
      var expandBtn = event.target.closest("#passport-expand");
      if (expandBtn) {
        var open = expandBtn.getAttribute("aria-expanded") !== "true";
        expandBtn.setAttribute("aria-expanded", open ? "true" : "false");
        expandBtn.textContent = open ? "기본 보기" : "전체 내용 확인";
        document.querySelectorAll("#passport-root .preview-extra").forEach(function (node) { node.hidden = !open; });
        return;
      }
      var saveBtn = event.target.closest("#passport-save");
      var finalBtn = event.target.closest("#passport-final");
      if (saveBtn) {
        event.preventDefault();
        commitPassport(false);
      }
      if (finalBtn) {
        event.preventDefault();
        commitPassport(true);
      }
    });

    document.getElementById("main").addEventListener("click", function (event) {
      var hold = event.target.closest("[data-archive-hold]");
      if (hold) {
        holdRecord(hold.getAttribute("data-archive-hold"));
        return;
      }
      var anonButton = event.target.closest("[data-archive-anon]");
      if (anonButton) { toggleAnonymous(anonButton.getAttribute("data-archive-anon")); return; }
      var remove = event.target.closest("[data-archive-delete]");
      if (remove) {
        deleteOwnRecord(remove.getAttribute("data-archive-delete"));
        return;
      }
      var button = event.target.closest("[data-withdraw]");
      if (!button) return;
      var record = findRecord(button.getAttribute("data-withdraw"));
      if (!record || record.authorId !== currentUser().authorId) return;
      if (!window.confirm("공개 동의를 철회하고 비공개로 바꿀까요?")) return;
      if (state.recordsMode !== "ok") return;
      var snap = cloneRecord(record);
      record.shareConsent = false;
      record.rightsConfirmed = false;
      record.fileShareConsent = false;
      record.visibility = "private";
      record.status = "draft";
      record.passportDraft = null;
      record.reviewAction = "";
      record.updatedAt = new Date().toISOString();
      if (!persistRecords()) {
        restoreRecord(record, snap);
        return;
      }
      render();
    });

    document.getElementById("contact-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var form = event.target;
      var alertBox = document.getElementById("contact-alert");
      var result = document.getElementById("contact-result");
      clearInvalid(form);
      result.hidden = true;
      var title = form.elements.title.value.trim();
      var body = form.elements.body.value.trim();
      var recordId = form.elements.recordId.value.trim();
      var messages = [];
      if (!title) {
        messages.push("문의 제목을 입력해 주세요.");
        form.elements.title.classList.add("is-invalid");
      }
      if (!body) {
        messages.push("문의 내용을 입력해 주세요.");
        form.elements.body.classList.add("is-invalid");
      }
      if (recordId && !/^X[0-9A-Za-z]+$/.test(recordId)) {
        messages.push("자료 번호는 X로 시작하는 번호입니다.");
        form.elements.recordId.classList.add("is-invalid");
      }
      if (messages.length) {
        alertBox.hidden = false;
        alertBox.textContent = messages.join(" ");
        return;
      }
      if (state.inquiriesMode !== "ok") {
        alertBox.hidden = false;
        alertBox.textContent = "문의 저장소를 사용할 수 없어 접수 내용을 남기지 않았습니다. 관리자에게 전송되지 않았습니다.";
        return;
      }
      var inquiry = {
        inquiryId: nextInquiryId(),
        type: form.elements.type.value,
        title: title,
        body: body,
        recordId: recordId,
        authorId: currentUser().authorId,
        createdAt: new Date().toISOString()
      };
      state.inquiries.push(inquiry);
      if (!safeSet(KEYS.inquiries, JSON.stringify(state.inquiries))) {
        state.inquiries.pop();
        state.inquiriesMode = "unavailable";
        showBanner();
        alertBox.hidden = false;
        alertBox.textContent = "이 브라우저에는 문의가 저장되지 않았습니다. 관리자에게 전송되지 않았습니다.";
        return;
      }
      alertBox.hidden = true;
      form.reset();
      result.hidden = false;
      result.textContent = inquiry.inquiryId + " 교육용 모의 접수로 이 브라우저에만 남겼습니다. 관리자에게 전송되지 않았습니다.";
    });

    window.addEventListener("hashchange", function (event) {
      onceSavedId = null;
      onceRouteKey = "";
      passportNotice = null;
      closePreview();
      closeLeave();
      var from = String(event.oldURL || "");
      from = from.indexOf("#") === -1 ? "#/" : from.slice(from.indexOf("#"));
      if (location.hash.indexOf("#/card/") !== 0) cardReturn = "";
      else if (from.indexOf("#/card/") !== 0) cardReturn = /^#\/(login|join|logout|demo|verify|pending|approved|reset)(?:[?\/]|$)/.test(from) ? "" : from;
      state.focusOnRender = true;
      closeMenus();
      render();
      if (!cardReturn) window.scrollTo(0, 0);
    });
  }

  function readStored(key, seedFn) {
    var got = safeGet(key);
    if (!got.ok) return { items: [], mode: "unavailable" };
    if (got.value === null) {
      var seeded = seedFn ? seedFn() : [];
      if (seedFn && !safeSet(key, JSON.stringify(seeded))) return { items: seeded, mode: "unavailable" };
      return { items: seeded, mode: "ok" };
    }
    try {
      var parsed = JSON.parse(got.value);
      if (!Array.isArray(parsed)) return { items: [], mode: "corrupt" };
      return { items: parsed, mode: "ok" };
    } catch (err) {
      return { items: [], mode: "corrupt" };
    }
  }

  function loadMembershipStores() {
    var members = readStored(KEYS.members, seedMembers);
    var departments = readStored(KEYS.departments, seedDepartments);
    var clubs = readStored(KEYS.clubs, seedClubs);
    var memberships = readStored(KEYS.memberships, seedMemberships);
    var requests = readStored(KEYS.requests, null);
    var roles = readStored(KEYS.roles, seedRoles);
    state.members = members.items.filter(function (item) { return item && typeof item.userId === "string"; });
    state.membersMode = members.mode;
    state.departments = departments.items.filter(function (item) { return item && typeof item.departmentId === "string"; });
    state.departmentsMode = departments.mode;
    state.clubs = clubs.items.filter(function (item) { return item && typeof item.clubId === "string"; });
    state.clubsMode = clubs.mode;
    state.memberships = memberships.items.filter(function (item) { return item && typeof item.membershipId === "string"; });
    state.membershipsMode = memberships.mode;
    state.requests = requests.items.filter(function (item) { return item && typeof item.requestId === "string"; });
    state.requestsMode = requests.mode;
    state.roles = roles.items.filter(function (item) { return item && typeof item.roleId === "string"; });
    state.rolesMode = roles.mode;
    ensureDepartmentClubs();
    ensureDemoClubMemberships();
  }

  function ensureExampleCards() {
    if (cloud.on || state.recordsMode !== "ok") return;   // 실서비스에서는 샘플 기록을 넣지 않는다.
    var changed = false;
    exampleCardSpecs().forEach(function (spec) {
      var matches = state.records.filter(function (record) { return record && record.title === spec.title; });
      if (!matches.length) return;
      var card = publishedExample(spec);
      card.recordId = matches[0].recordId;
      card.createdAt = matches[0].createdAt || card.createdAt;
      var same = Object.keys(card).every(function (key) {
        return JSON.stringify(matches[0][key]) === JSON.stringify(card[key]);
      });
      if (!same) {
        Object.keys(matches[0]).forEach(function (key) { delete matches[0][key]; });
        Object.keys(card).forEach(function (key) { matches[0][key] = card[key]; });
        changed = true;
      }
      if (matches.length > 1) {
        state.records = state.records.filter(function (record) {
          return record === matches[0] || !record || record.title !== spec.title;
        });
        changed = true;
      }
    });
    var kept = state.records.filter(function (record) {
      return record && record.groupId !== "G01" && record.groupId !== "G02";
    });
    if (kept.length !== state.records.length) {
      state.records = kept;
      changed = true;
    }
    exampleCardSpecs().forEach(function (spec) {
      if (state.records.some(function (record) { return record && record.title === spec.title; })) return;
      var card = publishedExample(spec);
      if (state.records.some(function (record) { return record.recordId === card.recordId; })) card.recordId = nextRecordId();
      state.records.push(card);
      changed = true;
    });
    if (changed) persistRecords();
  }

  // V4 시연용: 가상 학생이 너울 / WHY NOT 동아리 기록을 시험할 수 있도록 한 번만 소속을 더한다.
  // 기존 소속(가상 정책연구학회 등)과 기록은 지우지 않는다. 이미 처리했으면 다시 하지 않는다.
  function ensureDemoClubMemberships() {
    var flagKey = "p_infinite_v4_demo_clubs";
    var flag = safeGet(flagKey);
    if (!flag.ok || flag.value === "done" || state.membershipsMode !== "ok") return;
    var plan = [["S01", "NEOUL", "leader"], ["S02", "NEOUL", "member"], ["S03", "WHY", "leader"]];
    var now = stampNow();
    var max = 0;
    state.memberships.forEach(function (item) {
      var m = /^M(\d+)$/.exec(item.membershipId || "");
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    var added = 0;
    plan.forEach(function (row) {
      var member = findMember(row[0]);
      if (!member || member.role !== "student") return;
      if (state.memberships.some(function (item) { return item.userId === row[0] && item.clubId === row[1]; })) return;
      max += 1;
      state.memberships.push({ membershipId: "M" + String(max).padStart(2, "0"), userId: row[0], clubId: row[1], role: row[2], status: "active", startedAt: now, note: "V4 시연용" });
      added += 1;
    });
    if (added && !persistList("membershipsMode", KEYS.memberships, state.memberships)) return;
    safeSet(flagKey, "done");
  }

  function stampNow() { return new Date().toISOString(); }

  function seedDepartments() {
    return [{ departmentId: "D01", name: "행정학과", school: "가천대학교" }];
  }

  function seedMembers() {
    var now = "2026-03-01T00:00:00.000Z";
    function row(id, name, role, duty) {
      return { userId: id, displayName: name, role: role, accountStatus: "active", departmentId: "D01", duty: duty || "", welcomed: true, rejectReason: "", createdAt: now, updatedAt: now };
    }
    return [
      row("S01", "가상 학생 S01", "student", ""),
      row("S02", "가상 학생 S02", "student", ""),
      row("S03", "가상 학생 S03", "student", ""),
      row("P01", "가상 교수", "professor", "교수"),
      row("T01", "발표용 체험", "preview", "발표용 체험"),
      row("A02", "플랫폼 운영 담당자", "admin", "플랫폼 운영 담당자")
    ];
  }

  function seedClubs() {
    var now = "2026-03-01T00:00:00.000Z";
    return [
      { clubId: "WHY", name: "WHY NOT (진로학회)", intro: "", field: "진로학회", status: "active", listed: true, createdBy: "", createdAt: now, updatedAt: now },
      { clubId: "NEOUL", name: "너울 (정책학회)", intro: "", field: "정책학회", status: "active", listed: true, createdBy: "", createdAt: now, updatedAt: now },
      { clubId: "HANGOUT", name: "행아웃", intro: "", field: "", status: "active", listed: true, createdBy: "", createdAt: now, updatedAt: now }
    ];
  }

  function ensureDepartmentClubs() {
    if (state.clubsMode !== "ok") return;
    var changed = false;
    var retired = { G01: true, G02: true };
    var nextClubs = state.clubs.filter(function (club) { return club && !retired[club.clubId]; });
    if (nextClubs.length !== state.clubs.length) {
      state.clubs = nextClubs;
      changed = true;
    }
    if (state.membershipsMode === "ok") {
      var nextMemberships = state.memberships.filter(function (item) { return item && !retired[item.clubId]; });
      if (nextMemberships.length !== state.memberships.length) {
        state.memberships = nextMemberships;
        persistList("membershipsMode", KEYS.memberships, state.memberships);
      }
    }
    if (state.requestsMode === "ok") {
      var nextRequests = state.requests.filter(function (item) { return item && !retired[item.clubId]; });
      if (nextRequests.length !== state.requests.length) {
        state.requests = nextRequests;
        persistList("requestsMode", KEYS.requests, state.requests);
      }
    }
    if (state.membersMode === "ok") {
      var nextMembers = state.members.filter(function (item) { return item && item.userId !== "A01"; });
      if (nextMembers.length !== state.members.length) {
        state.members = nextMembers;
        persistList("membersMode", KEYS.members, state.members);
      }
    }
    if (state.rolesMode === "ok") {
      var nextRoles = state.roles.filter(function (item) { return item && item.userId !== "A01"; });
      if (nextRoles.length !== state.roles.length) {
        state.roles = nextRoles;
        persistList("rolesMode", KEYS.roles, state.roles);
      }
    }
    var now = "2026-03-01T00:00:00.000Z";
    [
      { clubId: "WHY", name: "WHY NOT (진로학회)", field: "진로학회" },
      { clubId: "NEOUL", name: "너울 (정책학회)", field: "정책학회" },
      { clubId: "HANGOUT", name: "행아웃", field: "" }
    ].forEach(function (item) {
      var existing = findClub(item.clubId);
      if (existing) {
        if (existing.name !== item.name) { existing.name = item.name; changed = true; }
        if (existing.field !== item.field) { existing.field = item.field; changed = true; }
        if (existing.listed !== true) { existing.listed = true; changed = true; }
        return;
      }
      state.clubs.push({ clubId: item.clubId, name: item.name, intro: "", field: item.field, status: "active", listed: true, createdBy: "", createdAt: now, updatedAt: now });
      changed = true;
    });
    if (changed) persistList("clubsMode", KEYS.clubs, state.clubs);
  }

  function isDepartmentClub(clubId) {
    return ["WHY", "NEOUL", "HANGOUT"].indexOf(clubId) !== -1;
  }

  function isListedClub(club) {
    return !!(club && club.status === "active" && club.listed !== false);
  }

  function seedMemberships() {
    var now = "2026-03-01T00:00:00.000Z";
    return [
      { membershipId: "M01", userId: "S01", clubId: "NEOUL", role: "leader", status: "active", startedAt: now },
      { membershipId: "M02", userId: "S02", clubId: "NEOUL", role: "member", status: "active", startedAt: now },
      { membershipId: "M03", userId: "S03", clubId: "WHY", role: "leader", status: "active", startedAt: now }
    ];
  }

  function seedRoles() {
    var now = "2026-03-01T00:00:00.000Z";
    return [
      { roleId: "R02", userId: "A02", role: "admin", status: "active", grantedBy: "seed", grantedAt: now },
      { roleId: "R03", userId: "P01", role: "professor", status: "active", grantedBy: "seed", grantedAt: now }
    ];
  }

  function persistList(modeName, key, list) {
    if (state[modeName] !== "ok") return false;
    var wrote = safeSet(key, JSON.stringify(list));
    if (!wrote) state[modeName] = "unavailable";
    showBanner();
    return wrote;
  }

  function findMember(id) {
    return state.members.filter(function (item) { return item.userId === id; })[0] || null;
  }

  function findClub(id) {
    return state.clubs.filter(function (item) { return item.clubId === id; })[0] || null;
  }

  function findRequest(id) {
    return state.requests.filter(function (item) { return item.requestId === id; })[0] || null;
  }

  function activeClubs(userId) {
    return state.memberships.filter(function (item) {
      return item.userId === userId && item.status === "active" && isActiveMember(userId, item.clubId);
    }).map(function (item) { return findClub(item.clubId); }).filter(Boolean);
  }

  function isClubOpen(clubId) {
    var club = findClub(clubId);
    return !!(club && club.status === "active");
  }

  function isActiveMember(userId, clubId) {
    var member = findMember(userId);
    if (!member || member.accountStatus !== "active" || member.role !== "student" || !clubId || !isClubOpen(clubId)) return false;
    return state.memberships.some(function (item) {
      return item.userId === userId && item.clubId === clubId && item.status === "active";
    });
  }

  function isClubLeader(userId, clubId) {
    if (!isActiveMember(userId, clubId)) return false;
    return state.memberships.some(function (item) {
      return item.userId === userId && item.clubId === clubId && item.status === "active" && item.role === "leader" && isClubOpen(clubId);
    });
  }

  function leaderCount(clubId) {
    return state.memberships.filter(function (item) {
      return item.clubId === clubId && item.status === "active" && item.role === "leader";
    }).length;
  }

  function accountLabel(status) {
    return { email_pending: "이메일 인증 대기", dept_pending: "학과 승인 대기", active: "이용 승인", rejected: "가입 거절", suspended: "이용 정지" }[status] || status;
  }

  function roleLabel(role) {
    return { student: "학생", professor: "교수", supervisor: "지도교수", admin: "운영 관리자", preview: "발표용 체험", guest: "방문자" }[role] || role;
  }

  function hashOf(route) {
    var query = route.params.toString();
    return "#" + route.path + (query ? "?" + query : "");
  }

  function gateRoute(route) {
    var user = currentUser();
    if (route.auth === "approved" && !canUseService(user)) return { redirect: user.authorId ? "#/pending" : "#/login" };
    if (route.auth === "verify" && (!user.authorId || user.accountStatus !== "email_pending")) return { redirect: user.authorId ? "#/pending" : "#/login" };
    if (cloud.on && user.authorId && signupPending()) {
      var open = route.view === "privacy" || route.view === "about" || (route.view === "auth" && (route.auth === "join" || route.auth === "logout"));
      return open ? {} : { redirect: "#/join" };
    }
    if (cloud.on && route.view === "auth" && /^(demo|verify|pending|approved)$/.test(route.auth || "")) return { redirect: user.authorId ? "#/" : "#/login" };
    if (cloud.on && user.authorId && route.view === "auth" && (route.auth === "login" || route.auth === "join" || !route.auth)) return { redirect: "#/" };
    // 실서비스: 비로그인은 HOME·ABOUT(+개인정보 보호 안내)만. 홈의 최근 공개 카드 3장은 눌러서 볼 수 있다.
    if (route.view === "recommend" && isStaff(user)) return { redirect: "#/studio" };
    if (route.view === "home" || route.view === "about" || route.view === "privacy" || route.view === "auth") return {};
    if (!user.authorId && route.view === "detail") {
      var guestId = decodeURIComponent(route.path.split("/")[2] || "");
      if (findRecord(guestId)) return {};
    }
    if (!user.authorId) return { redirect: "#/login?next=" + encodeURIComponent(hashOf(route)) };
    if (user.accountStatus !== "active") return { redirect: "#/pending" };
    if (route.view === "studio") return {};
    var recording = route.view === "record" || route.view === "once" || route.view === "trace" || route.view === "passport";
    if (recording && isNonClubAccount(user)) {
      if (route.view === "record") return {};
      return { redirect: "#/record" };
    }
    if (recording && !canRecord(user)) {
      if (user.role === "professor") return { redirect: "#/faculty" };
      return { route: { path: route.path, params: route.params, view: "auth", nav: "", title: "이용 안내", section: "students-only", auth: "students-only" } };
    }
    if ((route.view === "clubs" || route.view === "archive") && user.role !== "student" && !(route.view === "archive" && isSupervisor(user))) {
      return { route: { path: route.path, params: route.params, view: "auth", nav: "", title: "이용 안내", section: "students-only", auth: "students-only" } };
    }
    if (route.view === "faculty" && user.role !== "professor") return { redirect: "#/" };
    return {};
  }

  function safeNext(raw) {
    // URLSearchParams already decodes the outer next parameter; retain inner URL encoding.
    var next = String(raw || "");
    if (next.indexOf("#/") !== 0) return "";
    if (/^#\/(login|join|logout|demo|verify|pending|approved|reset)(?:[?/]|$)/.test(next)) return "";
    return next;
  }

  function clearAccountUi() {
    onceSavedId = null;
    onceRouteKey = "";
    onceRemoved = [];
    passportNotice = null;
    archiveNotice = "";
    studioNotice = null;
    leaveTarget = "";
    qaUi.notice = ""; qaUi.editAnswer = ""; qaUi.editComment = ""; qaUi.busy = false;
    askUi.activeId = ""; askUi.focusMessageId = ""; askUi.unsaved = null; askUi.draft = ""; askUi.notice = ""; askUi.sideOpen = false; askUi.justSent = false;
    var input = document.getElementById("ask-input");
    if (input) input.value = "";
    var recent = document.getElementById("home-recent");
    if (recent) recent.textContent = "";
    closePreview(); closeLeave();
  }

  function loginAs(id, fallback) {
    var member = findMember(id);
    if (!member) return;
    clearAccountUi();
    state.userId = member.userId;
    if (state.sessionMode === "ok" && !safeSet(KEYS.session, JSON.stringify({ authorId: member.userId }))) {
      state.sessionMode = "unavailable";
      showBanner();
    }
    var next = safeNext(parseRoute().params.get("next"));
    if (member.accountStatus !== "active") next = "#/pending";
    else if (!member.welcomed && member.role === "student" && /^U\d+$/.test(member.userId)) {
      member.welcomed = true;
      member.updatedAt = stampNow();
      persistList("membersMode", KEYS.members, state.members);
      next = "#/approved";
    }
    closeMenus();
    var destination = next || fallback || "#/";
    if (location.hash === destination) render();
    else location.hash = destination;
  }

  function logout() {
    if (cloud.on) { cloudLogout(); return; }
    clearAccountUi();
    state.userId = "";
    if (state.sessionMode === "ok") safeSet(KEYS.session, JSON.stringify({ authorId: "" }));
    closeMenus();
    if (location.hash === "#/logout") render();
    else location.hash = "#/logout";
  }

  function authShell(titleEn, titleKo, body) {
    return '<div class="auth-layout"><div><p class="kicker">ACCOUNT</p><h1 class="script flow-title" lang="en">' + titleEn + '</h1><p class="lede">' + titleKo + '</p>' + body + '</div><img src="assets/pip-stand.png" alt="서 있는 PIP"></div>';
  }

  function renderAuth(route) {
    var root = document.getElementById("auth-root");
    var mode = route.auth || "login";
    if (cloud.on && cloudRenderAuth(root, mode, route)) return;
    var user = currentUser();
    var nextTarget = safeNext(route.params.get("next"));
    var nextSuffix = nextTarget ? "?next=" + encodeURIComponent(nextTarget) : "";
    if (mode === "join") {
      root.innerHTML = authShell("Join us!", "닉네임만 남깁니다. 메일과 비밀번호는 받지 않습니다.",
        '<form id="auth-join" class="flow-card"><p id="auth-alert" class="form-alert" role="alert" hidden></p><label>닉네임 <span class="req">필수</span><input name="displayName" maxlength="40" autocomplete="off"></label><p class="field-hint">실명, 학번, 메일 주소는 입력하지 않습니다. 가입하면 학생 권한의 학과 승인 대기가 됩니다. 교수나 관리자 권한은 선택할 수 없습니다.</p><button class="btn btn-blue" type="submit">가입 신청</button></form><p><a href="#/login">로그인으로</a></p>');
      return;
    }
    if (mode === "verify") {
      root.innerHTML = authShell("Check your inbox later.", "실제 메일은 보내지 않았습니다.",
        '<article class="flow-card"><p>학교 이메일 인증은 아직 연결되지 않았습니다. 이 화면은 교육용 모의 절차이며, 인증이 완료된 것처럼 처리하지 않습니다.</p><p>다음 단계로 가면 학과 승인 대기가 됩니다. 학교 메일 확인만으로 행정학과 학생이 승인되지는 않습니다.</p><button type="button" class="btn btn-blue" id="auth-continue">학과 승인 대기로 이동</button></article>');
      return;
    }
    if (mode === "pending") {
      var status = user.authorId ? accountLabel(user.accountStatus) : "로그인 필요";
      var extra = user.accountStatus === "email_pending" ? '<p><a class="btn btn-line" href="#/verify">모의 안내 다시 보기</a></p>' : "";
      var reason = "";
      var member = findMember(user.authorId);
      if (member && member.rejectReason) reason = "<p>사유: " + esc(member.rejectReason) + "</p>";
      root.innerHTML = authShell("Please wait.", status, '<article class="flow-card"><p>이 상태는 교육용 모의 절차입니다. 이용 승인 전에는 라이브러리, 기록, Q&A, ASK PIP, 동아리 자료를 열 수 없습니다.</p>' + reason + extra + '<p><a href="#/">홈으로</a></p></article>');
      return;
    }
    if (mode === "reset") {
      root.innerHTML = authShell("Password later.", "비밀번호는 저장하지 않습니다.",
        '<article class="flow-card"><p>재설정 메일도 보내지 않습니다. 비밀번호 관리는 서버 인증을 연결할 때 제공합니다.</p><p><a class="btn btn-line" href="#/login">로그인으로</a></p></article>');
      return;
    }
    if (mode === "approved") {
      root.innerHTML = authShell("You are in.", "가입 승인이 완료되었습니다.",
        '<article class="flow-card"><p>이제 개인 기록과 학과 공개 자료를 이용할 수 있습니다. 동아리 가입은 필수가 아닙니다.</p><p><a class="btn btn-blue" href="#/">홈으로</a> <a class="btn btn-line" href="#/archive">내 기록</a></p></article>');
      return;
    }
    if (mode === "logout") {
      if (user.authorId) { logout(); return; }
      root.innerHTML = authShell("See you soon.", "로그아웃했습니다.",
        '<article class="flow-card"><p>기록과 북마크는 이 브라우저에 남아 있습니다.</p><p><a class="btn btn-blue" href="#/login">다시 로그인</a></p></article>');
      return;
    }
    if (mode === "students-only" && isStaff(user)) {
      var sv = isSupervisor(user);
      root.innerHTML = '<div class="admin-record"><div class="admin-record-copy"><h1>' + (sv ? "지도교수" : "관리자") + ' 계정이에요.</h1><p class="admin-record-sub">기록 작성은 학생 계정에서만 할 수 있어요.</p>' +
        '<article class="flow-card"><p>' + (sv ? "지도교수" : "관리자") + ' 계정은 경험카드를 작성하지 않아요.<br>' + (sv ? "학생들이 올린 기록은 PIP STUDIO에서 볼 수 있어요." : "학생들이 올린 기록의 공개 검토는 PIP STUDIO에서 할 수 있어요.") + '</p><p class="admin-record-actions"><a class="btn btn-blue" href="#/studio">PIP STUDIO로 가기</a> <a class="btn btn-line" href="#/library">LIBRARY</a></p></article></div>' +
        '<img src="assets/pip-no.png" alt="X 팻말을 든 PIP"></div>';
      return;
    }
    if (mode === "students-only") {
      root.innerHTML = authShell("Students only.", "이 기능은 승인된 학생 계정에서 이용합니다.",
        '<article class="flow-card"><p>교수 계정과 발표용 체험 계정에는 기록 작성과 동아리 관리 권한이 없습니다. 교수 계정은 학생의 비공개 자료와 동아리 내부 자료를 보지 않습니다.</p><p><a class="btn btn-line" href="#/library">LIBRARY</a></p></article>');
      return;
    }
    if (mode === "demo") {
      var presets = [
        ["S01", "시연 학생 S01 · 기존 가상 동아리 기록과 연결"],
        ["S02", "시연 학생 S02 · 기존 가상 동아리 기록과 연결"],
        ["S03", "시연 학생 S03 · 기존 가상 동아리 기록과 연결"],
        ["P01", "시연 교수 · 실제 교수 계정이 아닙니다"],
        ["T01", "발표용 체험 · 교수 계정이 아닙니다"],
        ["A02", "시연 관리자 · 플랫폼 운영 담당자"]
      ];
      root.innerHTML = authShell("Demo login.", "교육용 시연 계정입니다.",
        '<article class="flow-card"><p>발표용 가상 계정과 앞으로 가입할 회원 계정은 다릅니다. 비밀번호와 학교 포털 비밀번호는 받지 않습니다. 시연용 관리자 선택은 교육용이며, 실제 서비스에서는 제거할 예정입니다.</p><div class="account-list">' +
        presets.map(function (item) {
          return '<button type="button" class="btn btn-line" data-login-account="' + item[0] + '">' + esc(item[1]) + "</button>";
        }).join("") + '</div><p><a href="#/login' + esc(nextSuffix) + '">로그인 화면으로</a></p></article>');
      return;
    }
    var locals = state.members.filter(function (item) { return /^U\d+$/.test(item.userId); });
    root.innerHTML = authShell("Welcome back!", "다시 만나서 반가워요.",
      '<article class="flow-card"><p>비밀번호를 입력하지 않습니다. 실제 로그인과 학교 포털 인증은 아직 연결되지 않았습니다.</p><p><a class="btn btn-blue" href="#/demo' + esc(nextSuffix) + '">DEMO LOGIN</a></p><p class="field-hint">DEMO LOGIN은 교육용 시연 계정입니다. 가입으로 만든 계정과 구분됩니다.</p>' +
      (locals.length ? "<h2>이 브라우저의 가입 계정</h2><div class=\"account-list\">" + locals.map(function (item) {
        return '<button type="button" class="btn btn-line" data-login-account="' + esc(item.userId) + '">' + esc(item.displayName) + " · " + esc(accountLabel(item.accountStatus)) + "</button>";
      }).join("") + "</div>" : "") +
      '<p><a href="#/join">회원가입</a> · <a href="#/reset">비밀번호 재설정 안내</a></p></article>');
  }

  // ----- 비밀번호 보기/숨기기(눈 모양) 버튼 -----
  var EYE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="pw-slash" d="M4 4l16 16"/></svg>';

  function setEye(input, show) {
    var button = input.parentNode.querySelector(".pw-eye");
    input.type = show ? "text" : "password";
    if (!button) return;
    button.setAttribute("aria-pressed", show ? "true" : "false");
    button.setAttribute("aria-label", show ? "비밀번호 숨기기" : "비밀번호 보기");
  }

  function addEyes() {
    Array.prototype.forEach.call(document.querySelectorAll('input[type="password"]'), function (input) {
      if (input.parentNode.className === "pw-wrap") return;
      var wrap = document.createElement("span");
      wrap.className = "pw-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
      var button = document.createElement("button");
      button.type = "button";
      button.className = "pw-eye";
      button.innerHTML = EYE_SVG;
      button.addEventListener("click", function () { setEye(input, input.type === "password"); });
      wrap.appendChild(button);
      setEye(input, false);
    });
  }

  function watchPasswords() {
    addEyes();
    var authRoot = document.getElementById("auth-root");   // 로그인·가입 화면은 그때그때 새로 그려진다
    if (authRoot) new MutationObserver(addEyes).observe(authRoot, { childList: true, subtree: true });
  }

  function syncClubPass() {
    var select = document.getElementById("record-club");
    var wrap = document.getElementById("record-pass-wrap");
    if (!select || !wrap) return;
    // 이미 서버에 등록된 동아리원은 비밀번호를 다시 묻지 않는다.
    var member = cloud.on && !!select.value && isActiveMember(currentUser().authorId, select.value);
    wrap.hidden = !select.value || member;
    var ok = document.getElementById("record-club-ok");
    if (ok) ok.hidden = !member;
    var button = document.getElementById("record-auth");
    if (button) button.textContent = member ? "기록 작성하기" : "인증하기";
  }
  function submitClubAuth() {
    var select = document.getElementById("record-club");
    var pass = document.getElementById("record-club-pass");
    var alertBox = document.getElementById("record-auth-alert");
    var button = document.getElementById("record-auth");
    var clubId = select ? select.value : "";
    function fail(message) {
      if (button) button.disabled = false;
      if (!alertBox) return;
      alertBox.hidden = false;
      alertBox.textContent = message;
    }
    function enter() {
      if (button) button.disabled = false;
      sessionStorage.setItem(CLUB_AUTH_KEY, JSON.stringify({ clubId: clubId, userId: currentUser().authorId }));
      if (alertBox) { alertBox.hidden = true; alertBox.textContent = ""; }
      onceSavedId = null;
      onceRouteKey = "";
      location.hash = "#/once?mode=direct&scope=club&club=" + encodeURIComponent(clubId);
    }
    if (isNonClubAccount()) { fail("학과 내 동아리 소속인만 기록을 작성할 수 있어요."); return; }
    if (!clubId) { fail("소속 동아리를 선택해 주세요."); return; }
    if (!cloud.on || !cloud.user) { fail("서버에 연결되지 않아 인증할 수 없어요. 새로고침해 주세요."); return; }
    var userId = currentUser().authorId;
    if (isActiveMember(userId, clubId)) { enter(); return; }
    var typed = pass ? pass.value : "";
    if (pass) pass.value = "";
    if (!typed) { fail("비밀번호를 입력해 주세요."); return; }
    if (button) button.disabled = true;
    cloud.client.rpc("join_club", { p_club: clubId, p_password: typed }).then(function (res) {
      if (res.error) throw res.error;
      if (res.data !== true) { fail("비밀번호가 일치하지 않습니다."); return; }
      if (!isActiveMember(userId, clubId)) {
        state.memberships.push({ membershipId: "C-" + clubId, userId: userId, clubId: clubId, role: "member", status: "active", startedAt: stampNow() });
      }
      enter();
    }).catch(function (err) { fail(cloudErrorText(err)); });
  }

  function recordClubs(userId) {
    // V4: 동아리 활동 기록은 너울 / WHY NOT / 행아웃 중 가입 승인된 동아리만.
    // V5: 소속 동아리는 너울 / WHY NOT / 행아웃 세 곳 모두 고를 수 있다.
    return DEPT_CLUBS.filter(function (item) { return !!findClub(item.clubId); });
  }

  function renderRecord() {
    var clubs = recordClubs(currentUser().authorId);
    var select = document.getElementById("record-club");
    var note = document.getElementById("record-scope-note");
    if (!select) return;
    var blocked = isNonClubAccount();
    ["record-club-wrap", "record-pass-wrap", "record-auth"].forEach(function (id) {
      var node = document.getElementById(id);
      if (node) node.hidden = blocked;
    });
    if (blocked) {
      select.innerHTML = "";
      var needBlock = document.getElementById("record-member-need");
      if (needBlock) {
        needBlock.hidden = false;
        needBlock.innerHTML = "<strong>학과 내 동아리 소속인만 기록을 작성할 수 있어요.</strong>";
      }
      var okBlock = document.getElementById("record-club-ok");
      if (okBlock) okBlock.hidden = true;
      if (note) note.hidden = true;
      var alertBlock = document.getElementById("record-auth-alert");
      if (alertBlock) alertBlock.hidden = true;
      return;
    }
    var wanted = parseRoute().params.get("club") || "";
    var passInput = document.getElementById("record-club-pass");
    if (passInput && passInput.type !== "password") setEye(passInput, false);
    select.innerHTML = '<option value="">동아리 선택</option>' + clubs.map(function (club) {
      return '<option value="' + esc(club.clubId) + '">' + esc(club.label) + "</option>";
    }).join("");
    select.disabled = !clubs.length;
    var uid = currentUser().authorId;
    var mine = cloud.on ? clubs.filter(function (club) { return isActiveMember(uid, club.clubId); }) : [];
    if (clubs.some(function (club) { return club.clubId === wanted; })) select.value = wanted;
    else if (mine.length) select.value = mine[0].clubId;
    var need = document.getElementById("record-member-need");
    if (need) {
      need.innerHTML = "<strong>동아리원만 기록을 작성할 수 있어요.</strong> 동아리를 고르고 비밀번호로 인증해 주세요.";
      need.hidden = !(cloud.on && !mine.length);
    }
    if (note) {
      note.hidden = !!clubs.length;
      note.textContent = clubs.length ? "" : "등록된 동아리가 없습니다.";
    }
    syncClubPass();
  }

  function renderFaculty() {
    var root = document.getElementById("faculty-root");
    root.innerHTML = '<header class="page-intro"><p class="kicker">FACULTY</p><h1>허용된 운영 현황</h1><p>교수 계정으로 볼 수 있는 학과 공개 자료만 집계합니다. 학생 비공개 기록, 동아리 내부 자료, 개인 질문 기록은 포함하지 않습니다.</p></header><div class="stat-grid"><article class="stat-card"><h2>학과 공개 경험카드</h2><p>' + publicRecords().length + '</p></article></div><p><a class="btn btn-blue" href="#/library">LIBRARY 검색</a></p>';
  }

  function renderProfile() {
    var root = document.getElementById("profile-root");
    var user = currentUser();
    if (cloud.on && user.authorId) { cloudRenderProfile(root, user); return; }
    var member = findMember(user.authorId);
    if (!member) {
      root.innerHTML = '<article class="flow-card"><h1>로그인이 필요합니다.</h1><p><a class="btn btn-blue" href="#/login">LOGIN</a></p></article>';
      return;
    }
    var demo = /^(S|A|P|T)\d+$/.test(member.userId);
    root.innerHTML = '<header class="page-intro"><p class="kicker">ACCOUNT</p><h1>나의 계정</h1><p>' + esc(memberTypeText(user)) + '</p></header><form id="profile-form" class="flow-card"><p id="profile-alert" class="form-alert" role="status" hidden></p><p class="account-row"><span>이메일</span>' + esc(member.email || "이 브라우저 계정에는 메일이 없습니다.") + '</p><p class="account-row"><span>소속</span>' + esc(affiliationText(user)) + '</p><label class="account-nick">닉네임<input type="text" name="displayName" maxlength="40" value="' + esc(member.displayName) + '"></label><p class="field-hint">실명, 학번, 비밀번호는 받지 않습니다.</p><p>상태: ' + esc(accountLabel(member.accountStatus)) + '</p>' +
      (demo ? '<p class="field-hint">이 계정은 교육용 시연 계정입니다. 앞으로 가입하는 회원 계정과 구분됩니다.</p>' : '') +
      '<button class="btn btn-blue" type="submit">닉네임 저장</button></form>';
  }

  function saveProfileName(form) {
    if (cloud.on) return cloudSaveNickname(form);
    var member = findMember(currentUser().authorId);
    if (!member) return "로그인 후 저장할 수 있습니다.";
    var name = form.elements.displayName.value.trim();
    if (!name || name.length > 40) return "닉네임을 40자 안으로 입력해 주세요.";
    member.displayName = name;
    member.updatedAt = stampNow();
    if (!persistList("membersMode", KEYS.members, state.members)) return "저장하지 못했습니다.";
    render();
    var alertBox = document.getElementById("profile-alert");
    if (alertBox) {
      alertBox.hidden = false;
      alertBox.textContent = "닉네임을 저장했습니다.";
    }
    return "";
  }

  function renderClubs(route) {
    var root = document.getElementById("clubs-root");
    var user = currentUser();
    if (route.path === "/clubs/manage") {
      root.innerHTML = clubManageHtml(route.params.get("id") || "", user);
      return;
    }
    if (route.path === "/clubs/materials") {
      root.innerHTML = clubMaterialsHtml(route.params.get("id") || "", user);
      return;
    }
    var mine = activeClubs(user.authorId);
    var pending = state.requests.filter(function (item) {
      return item.userId === user.authorId && item.status === "pending";
    });
    var openClubs = state.clubs.filter(isListedClub);
    root.innerHTML = '<header class="page-intro"><p class="kicker">MY CLUBS</p><h1 class="script flow-title" lang="en">My Clubs.</h1><p class="lede">우리의 경험이 모이는 공간.</p><p>동아리 가입은 필수가 아닙니다. 개인 기록과 학과 공개 자료는 소속 없이도 이용합니다.</p></header>' +
      "<h2>내가 소속된 동아리</h2>" + (mine.length ? '<div class="club-grid">' + mine.map(function (club) { return clubCard(club, user); }).join("") + "</div>" : '<p class="empty">아직 가입된 동아리가 없습니다.</p>') +
      "<h2>가입 승인 대기</h2>" + (pending.length ? pending.map(function (item) {
        var club = findClub(item.clubId);
        var label = item.kind === "register" ? "동아리 등록" : item.kind === "leader" ? "대표 변경" : "가입";
        return '<article class="row-card"><span>' + esc(label) + " · " + esc(club ? club.name : item.clubId) + ' · 승인 대기</span><button type="button" class="btn btn-line" data-cancel-request="' + esc(item.requestId) + '">가입 신청 취소</button></article>';
      }).join("") : '<p class="empty">대기 중인 신청이 없습니다.</p>') +
      "<h2>행정학과 동아리 찾아보기</h2><div class=\"club-grid\">" + openClubs.map(function (club) { return clubCard(club, user); }).join("") + "</div>" +
      '<form id="club-register" class="flow-card"><h2>새로운 동아리 등록 신청</h2><p id="club-register-alert" class="form-alert" role="alert" hidden></p><p class="field-hint">운영진이 승인하기 전에는 정식 목록에 나오지 않습니다.</p><label>동아리명 <span class="req">필수</span><input name="name" maxlength="40"></label><label>동아리 소개<textarea name="intro" maxlength="400"></textarea></label><label>활동 분야<select name="field"><option>진로</option><option>정책</option><option>행사</option><option>학술</option><option>봉사</option><option>기타</option></select></label><label>등록 요청 사유<textarea name="reason" maxlength="400"></textarea></label><p class="field-hint">대표 신청자는 현재 로그인한 학생입니다. 신청만으로 플랫폼 관리자 권한이 생기지 않습니다.</p><button class="btn btn-blue" type="submit">등록 신청</button></form>';
  }

  function clubCard(club, user) {
    var mine = isActiveMember(user.authorId, club.clubId);
    var leader = isClubLeader(user.authorId, club.clubId);
    var pendingReq = state.requests.filter(function (item) {
      return item.userId === user.authorId && item.clubId === club.clubId && item.kind === "join" && item.status === "pending";
    })[0];
    var legacy = club.listed === false ? '<p class="field-hint">기존 가상 동아리입니다. 행정학과 동아리 목록에는 넣지 않았고, 이미 연결된 기록만 유지합니다.</p>' : "";
    var intro = club.intro ? "<p>" + esc(club.intro) + "</p>" : '<p class="field-hint">소개와 로고, 대표 정보는 아직 등록되지 않았습니다.</p>';
    var icon = '<p class="exp-meta" aria-hidden="true">▣ ' + esc(isDepartmentClub(club.clubId) ? "행정학과 동아리" : (club.field || "분야 미등록")) + "</p>";
    var actions = "";
    if (mine) {
      actions += '<p class="exp-meta">가입 상태 · ' + (leader ? "대표" : "구성원") + "</p>";
      actions += '<a class="btn btn-line" href="#/clubs/materials?id=' + esc(club.clubId) + '">동아리 내부 자료 보기</a> ';
      actions += '<a class="btn btn-line" href="#/record?scope=club&club=' + esc(club.clubId) + '">동아리 활동 기록하기</a> ';
      if (leader) actions += '<a class="btn btn-blue" href="#/clubs/manage?id=' + esc(club.clubId) + '">회원관리</a> ';
      if (!(leader && leaderCount(club.clubId) < 2)) actions += '<button type="button" class="btn btn-line" data-leave-club="' + esc(club.clubId) + '">탈퇴하기</button>';
    } else if (pendingReq) {
      actions += '<p class="exp-meta">가입 상태 · 승인 대기</p><button type="button" class="btn btn-line" data-cancel-request="' + esc(pendingReq.requestId) + '">가입 신청 취소</button>';
    } else if (isListedClub(club)) {
      actions += '<button type="button" class="btn btn-line" data-join-club="' + esc(club.clubId) + '">가입 신청</button>';
    }
    return '<article class="flow-card">' + icon + "<h2>" + esc(club.name) + "</h2>" + intro + legacy + actions + "</article>";
  }

  function clubMaterialsHtml(clubId, user) {
    var club = findClub(clubId);
    if (!club || !isActiveMember(user.authorId, club.clubId)) {
      return '<article class="flow-card"><h1>가입이 승인된 구성원만 내부 자료를 볼 수 있습니다.</h1><p>가입 신청만으로는 열람할 수 없습니다.</p><p><a href="#/clubs">MY CLUBS</a></p></article>';
    }
    var rows = state.records.filter(function (record) {
      return record.groupId === club.clubId && record.visibility === "club" && record.status === "approved" && record.authorVerified === true && record.shareConsent === true && record.held !== true && canView(record, user);
    });
    return '<a class="back-link" href="#/clubs">← MY CLUBS</a><header class="page-intro"><h1>' + esc(club.name) + '</h1><p>이 동아리 구성원에게 공유된 경험카드입니다.</p></header>' +
      (rows.length ? rows.map(function (record) {
        return '<article class="row-card"><a href="#/card/' + esc(record.recordId) + '">' + esc(record.title || record.recordId) + "</a></article>";
      }).join("") : '<p class="empty">공유된 내부 자료가 없습니다.</p>');
  }

  function clubManageHtml(clubId, user) {
    var club = findClub(clubId);
    if (!club || !isClubLeader(user.authorId, club.clubId)) {
      return '<article class="flow-card"><h1>이 동아리의 대표만 회원을 관리할 수 있습니다.</h1><p><a href="#/clubs">MY CLUBS</a></p></article>';
    }
    var members = state.memberships.filter(function (item) { return item.clubId === club.clubId && item.status === "active"; });
    var waits = state.requests.filter(function (item) { return item.clubId === club.clubId && item.kind === "join" && item.status === "pending"; });
    return '<a class="back-link" href="#/clubs">← MY CLUBS</a><header class="page-intro"><h1>' + esc(club.name) + '</h1><p>이 동아리의 회원만 관리합니다. 다른 동아리 회원은 바꿀 수 없습니다.</p></header>' +
      "<h2>가입 신청</h2>" + (waits.length ? waits.map(function (item) {
        var who = findMember(item.userId);
        return '<article class="row-card"><span>' + esc(who ? who.displayName : item.userId) + '</span><span class="row-actions"><button type="button" class="btn btn-blue" data-decide-join="approve" data-id="' + esc(item.requestId) + '">승인</button><button type="button" class="btn btn-line" data-decide-join="reject" data-id="' + esc(item.requestId) + '">거절</button></span></article>';
      }).join("") : '<p class="empty">대기 중인 가입 신청이 없습니다.</p>') +
      "<h2>회원</h2>" + members.map(function (item) {
        var who = findMember(item.userId);
        var end = item.userId === user.authorId ? "" : '<button type="button" class="btn btn-line" data-end-member="' + esc(item.membershipId) + '">자격 종료</button>';
        return '<article class="row-card"><span>' + esc(who ? who.displayName : item.userId) + " · " + (item.role === "leader" ? "대표" : "구성원") + "</span>" + end + "</article>";
      }).join("") +
      '<form id="club-edit" class="flow-card" data-id="' + esc(club.clubId) + '"><h2>기본정보</h2><p id="club-edit-alert" class="form-alert" role="alert" hidden></p><label>동아리명<input name="name" maxlength="40" value="' + esc(club.name) + '"' + (isDepartmentClub(club.clubId) ? " readonly" : "") + '> </label><label>소개<textarea name="intro" maxlength="400">' + esc(club.intro || "") + '</textarea></label><label>활동 분야<select name="field">' + ["진로학회", "정책학회", "정책", "행사", "학술", "봉사", "기타"].concat(club.field && ["진로학회", "정책학회", "정책", "행사", "학술", "봉사", "기타"].indexOf(club.field) < 0 ? [club.field] : []).map(function (name) {
        return "<option" + (club.field === name ? " selected" : "") + ">" + name + "</option>";
      }).join("") + '</select></label><button class="btn btn-blue" type="submit">기본정보 저장</button></form>' +
      '<form id="leader-request" class="flow-card"><h2>대표 변경 신청</h2><p class="field-hint">운영진이 승인해야 대표가 바뀝니다.</p><label>다음 대표<select name="nextLeader">' + members.filter(function (item) { return item.userId !== user.authorId; }).map(function (item) {
        var who = findMember(item.userId);
        return '<option value="' + esc(item.userId) + '">' + esc(who ? who.displayName : item.userId) + "</option>";
      }).join("") + '</select></label><button class="btn btn-line" type="submit">변경 신청</button></form>';
  }

  function memberClubsText(row) {
    var names = (row.club_ids || []).map(function (id) { return clubShortLabel(id) || id; });
    if (names.length) return names.join(", ");
    return row.member_kind === "guest" ? "비동아리원" : "-";
  }
  // 서버의 전체 회원 목록. 이메일은 DB에서 앞 2글자만 남기고 가려서 내려온다.
  function directoryTableHtml() {
    if (!cloud.directory) return '<p class="empty">회원 목록을 불러오지 못했어요. Supabase에서 10_update.sql을 실행했는지 확인해 주세요.</p>';
    var rows = cloud.directory;
    return '<div class="table-wrap"><table class="data-table"><thead><tr><th>계정</th><th>소속 동아리</th><th>역할</th><th>상태</th><th>가입일</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (row) {
        return "<tr><td>" + esc(row.nickname || "닉네임 없음") + (row.email_masked ? '<br><small class="muted">' + esc(row.email_masked) + "</small>" : "") + "</td><td>" + esc(memberClubsText(row)) +
          "</td><td>" + esc(roleLabel(row.role)) + "</td><td>" + esc(accountLabel(row.status)) + "</td><td>" + esc(formatDate(row.created_at)) + "</td></tr>";
      }).join("") : '<tr><td colspan="5">표시할 회원이 없습니다.</td></tr>') +
      "</tbody></table></div>";
  }

  function membersAdminHtml(params) {
    var tab = !cloud.on && params.get("tab") === "pending" ? "pending" : "all";
    var head = '<header class="studio-block"><h1>회원관리</h1><p>가입 승인과 역할 부여는 운영 관리자만 할 수 있어요. 권한은 서버(DB)에서 확인돼요.</p></header><p><a href="#/studio/members">전체</a>' + (cloud.on ? "" : ' · <a href="#/studio/members?tab=pending">학과 승인 대기</a>') + "</p>";
    if (cloud.on) return head + directoryTableHtml();
    var rows = state.members.filter(function (item) { return tab === "all" || item.accountStatus === "dept_pending"; });
    return head + '<div class="table-wrap"><table class="data-table"><thead><tr><th>계정</th><th>이름</th><th>역할</th><th>상태</th><th>처리</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (item) {
        var buttons = "";
        var mine = item.userId === currentUser().authorId;
        if (item.accountStatus === "dept_pending") buttons += adminBtn("approve", item.userId, "승인") + adminBtn("reject", item.userId, "거절");
        else if (item.role !== "admin" && (item.accountStatus === "suspended" || item.accountStatus === "rejected")) buttons += adminBtn("restore", item.userId, "이용 복구");
        else if (item.accountStatus === "active" && !mine && item.role !== "admin") {
          if (item.role === "student" || item.role === "preview" || item.role === "professor") buttons += adminBtn("suspend", item.userId, "이용 정지");
          if (item.role === "professor") buttons += adminBtn("student", item.userId, "학생으로");
        }
        return "<tr><td>" + esc(item.userId) + "</td><td>" + esc(item.displayName) + "</td><td>" + esc(roleLabel(item.role)) + "</td><td>" + esc(accountLabel(item.accountStatus)) + "</td><td>" + buttons + "</td></tr>";
      }).join("") : '<tr><td colspan="5">표시할 회원이 없습니다.</td></tr>') +
      "</tbody></table></div>";
  }

  function adminBtn(action, id, label) {
    return '<button type="button" class="btn btn-line" data-member-action="' + action + '" data-id="' + esc(id) + '">' + label + "</button> ";
  }

  // 동아리 관리: 읽기 전용 현황. 숫자는 DB 함수 club_overview()가 센다.
  function clubsAdminHtml() {
    var head = '<header class="studio-block"><h1>동아리 관리</h1><p>동아리별 구성원과 기록 현황이에요. 학기별 운영 보고에 활용할 수 있어요.</p></header><h2>동아리 목록</h2>';
    var rows = cloud.on ? cloud.clubStats : state.clubs.filter(function (club) { return club.status === "active"; }).map(function (club) {
      function count(test) { return state.records.filter(function (r) { return r.groupId === club.clubId && test(r); }).length; }
      return {
        name: club.name,
        members: state.memberships.filter(function (m) { return m.clubId === club.clubId && m.status === "active"; }).length,
        cards: count(function (r) { return r.status === "approved" && r.visibility !== "private"; }),
        pending: count(function (r) { return r.status === "pending" && r.visibility !== "private"; })
      };
    });
    if (!rows) return head + '<p class="empty">동아리 현황을 불러오지 못했어요. Supabase에서 11_update.sql을 실행했는지 확인해 주세요.</p>';
    return head + '<div class="table-wrap"><table class="data-table"><thead><tr><th>동아리</th><th>상태</th><th>구성원</th><th>경험카드</th><th>승인 대기</th></tr></thead><tbody>' +
      rows.map(function (row) {
        return "<tr><td>" + esc(row.name) + "</td><td>운영 중</td><td>" + Number(row.members || 0) + "</td><td>" + Number(row.cards || 0) + "</td><td>" + Number(row.pending || 0) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  function loadClubStats() {
    return cloud.client.rpc("club_overview").then(function (res) { return res.error ? null : (res.data || []); }, function () { return null; });
  }
  // 동아리 관리 화면을 열 때마다 새 숫자를 받는다. 값이 달라졌을 때만 다시 그린다.
  function refreshClubStats() {
    if (!cloud.on || !cloud.user) return;
    cloud.queue.then(loadClubStats).then(function (rows) {
      if (!rows || JSON.stringify(rows) === JSON.stringify(cloud.clubStats)) return;
      cloud.clubStats = rows;
      var route = parseRoute();
      if (route.view === "studio" && route.section === "clubs") renderStudio();
    });
  }

  // LocalStorage has no multi-key transaction. Keep a snapshot and roll back written keys on failure.
  function membershipSnapshot(names) {
    return names.map(function (name) {
      return { name: name, key: KEYS[name], mode: name === "requests" ? "requestsMode" : name + "Mode", data: JSON.stringify(state[name]), stored: safeGet(KEYS[name]) };
    });
  }

  function commitMembership(snapshot, audit) {
    var written = [];
    var ok = snapshot.every(function (item) { return item.stored.ok && state[item.mode] === "ok"; });
    if (ok) {
      for (var i = 0; i < snapshot.length; i++) {
        var item = snapshot[i];
        if (!safeSet(item.key, JSON.stringify(state[item.name]))) { state[item.mode] = "unavailable"; ok = false; break; }
        written.push(item);
      }
    }
    if (ok && audit) ok = audit();
    if (ok) return true;
    snapshot.forEach(function (item) { state[item.name] = JSON.parse(item.data); });
    var restored = true;
    written.reverse().forEach(function (item) {
      try {
        if (item.stored.value === null) localStorage.removeItem(item.key);
        else localStorage.setItem(item.key, item.stored.value);
      } catch (err) { restored = false; state[item.mode] = "unavailable"; }
    });
    showBanner();
    var message = restored ? "저장하지 못했습니다. 회원 및 동아리 상태를 변경하지 않았습니다." : "저장 및 복원에 실패했습니다. 새로고침 후 회원 상태를 확인해 주세요.";
    if (isAdmin()) studioNotice = message;
    render();
    var banner = document.getElementById("storage-banner");
    if (banner) { banner.hidden = false; banner.textContent = message; }
    return false;
  }

  function memberAdminAction(action, id) {
    if (!isAdmin()) return;
    var member = findMember(id);
    if (!member || member.role === "admin") return;
    if (member.role === "preview" && action !== "suspend" && action !== "restore") return;
    var snap = JSON.parse(JSON.stringify(member));
    var transaction = membershipSnapshot(["members", "roles"]);
    var now = stampNow();
    if (action === "approve" && member.accountStatus === "dept_pending") member.accountStatus = "active";
    else if (action === "reject" && (member.accountStatus === "dept_pending" || member.accountStatus === "email_pending")) member.accountStatus = "rejected";
    else if (action === "suspend" && member.accountStatus === "active" && member.userId !== currentUser().authorId) member.accountStatus = "suspended";
    else if (action === "restore" && (member.accountStatus === "suspended" || member.accountStatus === "rejected")) member.accountStatus = "active";
    else if (action === "student" && member.role === "professor" && member.userId !== currentUser().authorId) {
      member.role = "student";
      member.duty = "";
    } else return;
    member.updatedAt = now;
    if (member.role !== snap.role) {
      state.roles.forEach(function (role) {
        if (role.userId === member.userId && role.role !== member.role && role.status === "active") role.status = "ended";
      });
    }
    if (!commitMembership(transaction, function () {
      return logQa("회원 상태 변경", "member", member.userId, snap.accountStatus + "/" + snap.role, member.accountStatus + "/" + member.role, "");
    })) return;
    studioNotice = "회원 상태를 저장했습니다.";
    render();
  }

  function clubAdminAction(action, requestId) {
    if (!isAdmin()) return;
    var request = findRequest(requestId);
    var club = request ? findClub(request.clubId) : null;
    if (!request || request.status !== "pending" || !club) return;
    var transaction = membershipSnapshot(["clubs", "requests", "memberships"]);
    var now = stampNow();
    if (action === "approve" && request.kind === "register") {
      var applicant = findMember(request.userId);
      if (!applicant || applicant.accountStatus !== "active" || applicant.role !== "student" || club.status !== "pending") return;
      club.status = "active";
      request.status = "approved";
      state.memberships.push({ membershipId: nextSerial(state.memberships, "membershipId", "M"), userId: request.userId, clubId: club.clubId, role: "leader", status: "active", startedAt: now });
    } else if (action === "approve" && request.kind === "leader") {
      var nextId = request.nextLeaderId;
      if (!isActiveMember(nextId, club.clubId)) return;
      state.memberships.forEach(function (item) {
        if (item.clubId === club.clubId && item.status === "active" && item.role === "leader") item.role = "member";
        if (item.userId === nextId && item.clubId === club.clubId && item.status === "active") item.role = "leader";
      });
      request.status = "approved";
    } else if (action === "reject") {
      request.status = "rejected";
      if (request.kind === "register") club.status = "rejected";
    } else return;
    request.decidedAt = now;
    request.decidedBy = currentUser().authorId;
    club.updatedAt = now;
    if (!commitMembership(transaction, function () {
      return logQa(action === "approve" ? "동아리 요청 승인" : "동아리 요청 거절", "club", club.clubId, "pending", request.status, "");
    })) return;
    studioNotice = "동아리 요청을 처리했습니다.";
    render();
  }

  function signupMember(name) {
    name = String(name || "").trim();
    if (!name || name.length > 40) return "닉네임을 40자 안으로 입력해 주세요.";
    if (state.membersMode !== "ok") return "회원 저장소를 사용할 수 없습니다.";
    var now = stampNow();
    var member = { userId: nextSerial(state.members, "userId", "U"), displayName: name, role: "student", accountStatus: "email_pending", departmentId: "D01", duty: "", welcomed: false, rejectReason: "", createdAt: now, updatedAt: now };
    state.members.push(member);
    if (!persistList("membersMode", KEYS.members, state.members)) {
      state.members.pop();
      return "가입 신청이 저장되지 않았습니다.";
    }
    state.userId = member.userId;
    if (state.sessionMode === "ok") safeSet(KEYS.session, JSON.stringify({ authorId: member.userId }));
    location.hash = "#/verify";
    return "";
  }

  function registerClub(form) {
    var user = currentUser();
    if (!canRecord(user)) return "승인된 학생만 동아리를 신청할 수 있습니다.";
    var name = form.elements.name.value.trim();
    var intro = form.elements.intro.value.trim();
    var field = form.elements.field.value;
    var reason = form.elements.reason.value.trim();
    if (!name) return "동아리명을 입력해 주세요.";
    if (state.clubs.some(function (club) { return club.name === name && club.status !== "rejected"; })) return "같은 이름의 동아리 신청이 이미 있습니다.";
    var now = stampNow();
    var club = { clubId: nextSerial(state.clubs, "clubId", "C"), name: name, intro: intro, field: field, status: "pending", listed: true, createdBy: user.authorId, createdAt: now, updatedAt: now };
    var request = { requestId: nextSerial(state.requests, "requestId", "JR"), kind: "register", userId: user.authorId, clubId: club.clubId, reason: reason, status: "pending", createdAt: now };
    state.clubs.push(club);
    state.requests.push(request);
    if (!persistList("clubsMode", KEYS.clubs, state.clubs) || !persistList("requestsMode", KEYS.requests, state.requests)) {
      state.clubs.pop();
      state.requests.pop();
      return "등록 신청이 저장되지 않았습니다.";
    }
    render();
    return "";
  }

  function joinClub(clubId) {
    var user = currentUser();
    if (!canRecord(user) || !isListedClub(findClub(clubId)) || isActiveMember(user.authorId, clubId)) return;
    if (state.requests.some(function (item) { return item.userId === user.authorId && item.clubId === clubId && item.kind === "join" && item.status === "pending"; })) return;
    state.requests.push({ requestId: nextSerial(state.requests, "requestId", "JR"), kind: "join", userId: user.authorId, clubId: clubId, status: "pending", createdAt: stampNow() });
    if (!persistList("requestsMode", KEYS.requests, state.requests)) state.requests.pop();
    render();
  }

  function cancelRequest(requestId) {
    var request = findRequest(requestId);
    if (!request || request.userId !== currentUser().authorId || request.status !== "pending") return;
    request.status = "cancelled";
    if (request.kind === "register") {
      var club = findClub(request.clubId);
      if (club && club.status === "pending") club.status = "rejected";
      persistList("clubsMode", KEYS.clubs, state.clubs);
    }
    persistList("requestsMode", KEYS.requests, state.requests);
    render();
  }

  function leaveClub(clubId) {
    var user = currentUser();
    if (isClubLeader(user.authorId, clubId) && leaderCount(clubId) < 2) return;
    var membership = state.memberships.filter(function (item) {
      return item.userId === user.authorId && item.clubId === clubId && item.status === "active";
    })[0];
    if (!membership) return;
    var transaction = membershipSnapshot(["memberships"]);
    membership.status = "ended";
    membership.endedAt = stampNow();
    if (commitMembership(transaction)) render();
  }

  function decideJoin(requestId, approve) {
    var request = findRequest(requestId);
    if (!request || request.kind !== "join" || request.status !== "pending") return;
    if (!isClubLeader(currentUser().authorId, request.clubId)) return;
    var applicant = findMember(request.userId);
    if (approve && (!applicant || applicant.accountStatus !== "active" || applicant.role !== "student")) return;
    var transaction = membershipSnapshot(["requests", "memberships"]);
    request.status = approve ? "approved" : "rejected";
    request.decidedAt = stampNow();
    request.decidedBy = currentUser().authorId;
    if (approve && !isActiveMember(request.userId, request.clubId)) {
      state.memberships.push({ membershipId: nextSerial(state.memberships, "membershipId", "M"), userId: request.userId, clubId: request.clubId, role: "member", status: "active", startedAt: request.decidedAt });
    }
    if (commitMembership(transaction)) render();
  }

  function endMembership(membershipId) {
    var membership = state.memberships.filter(function (item) { return item.membershipId === membershipId; })[0];
    if (!membership || membership.status !== "active") return;
    if (!isClubLeader(currentUser().authorId, membership.clubId) || membership.userId === currentUser().authorId) return;
    var transaction = membershipSnapshot(["memberships"]);
    membership.status = "ended";
    membership.endedAt = stampNow();
    if (commitMembership(transaction)) render();
  }

  function saveClubInfo(form) {
    var club = findClub(form.getAttribute("data-id"));
    if (!club || !isClubLeader(currentUser().authorId, club.clubId)) return "이 동아리의 대표만 수정할 수 있습니다.";
    var name = form.elements.name.value.trim();
    if (!name) return "동아리명을 입력해 주세요.";
    if (!isDepartmentClub(club.clubId)) club.name = name;
    club.intro = form.elements.intro.value.trim();
    if (!isDepartmentClub(club.clubId)) club.field = form.elements.field.value;
    club.updatedAt = stampNow();
    if (!persistList("clubsMode", KEYS.clubs, state.clubs)) return "저장하지 못했습니다.";
    render();
    return "";
  }

  function requestLeader(form) {
    var user = currentUser();
    var route = parseRoute();
    var clubId = route.params.get("id") || "";
    var nextId = form.elements.nextLeader.value;
    if (!isClubLeader(user.authorId, clubId) || !isActiveMember(nextId, clubId) || nextId === user.authorId) return;
    state.requests.push({ requestId: nextSerial(state.requests, "requestId", "JR"), kind: "leader", userId: user.authorId, clubId: clubId, nextLeaderId: nextId, status: "pending", createdAt: stampNow() });
    if (!persistList("requestsMode", KEYS.requests, state.requests)) state.requests.pop();
    render();
  }

  function closeClub(clubId) {
    if (!isAdmin()) return;
    var club = findClub(clubId);
    if (!club || club.status !== "active") return;
    var before = club.status;
    club.status = "closed";
    club.updatedAt = stampNow();
    if (!persistList("clubsMode", KEYS.clubs, state.clubs) || !logQa("동아리 운영 종료", "club", club.clubId, before, "closed", "")) {
      club.status = before;
      persistList("clubsMode", KEYS.clubs, state.clubs);
      return;
    }
    studioNotice = "동아리 운영을 종료했습니다. 내부 자료 열람도 끝납니다.";
    render();
  }

  function assignLeader(form) {
    if (!isAdmin()) return;
    var club = findClub(form.elements.clubId.value);
    var member = findMember(form.elements.userId.value.trim());
    if (!club || club.status !== "active" || !member || member.role !== "student" || member.accountStatus !== "active") return;
    var transaction = membershipSnapshot(["memberships"]);
    var now = stampNow();
    state.memberships.forEach(function (item) {
      if (item.clubId === club.clubId && item.status === "active" && item.role === "leader") item.role = "member";
    });
    var mine = state.memberships.filter(function (item) { return item.userId === member.userId && item.clubId === club.clubId && item.status === "active"; })[0];
    if (mine) mine.role = "leader";
    else state.memberships.push({ membershipId: nextSerial(state.memberships, "membershipId", "M"), userId: member.userId, clubId: club.clubId, role: "leader", status: "active", startedAt: now });
    if (!commitMembership(transaction, function () { return logQa("동아리 대표 지정", "club", club.clubId, "", member.userId, ""); })) return;
    studioNotice = "대표를 지정했습니다.";
    render();
  }

  function bindMembership() {
    document.getElementById("menu-logout").addEventListener("click", logout);
    var studioLogout = document.getElementById("studio-logout");
    if (studioLogout) studioLogout.addEventListener("click", logout);
    document.getElementById("record-club").addEventListener("change", function () {
      var alertBox = document.getElementById("record-auth-alert");
      var pass = document.getElementById("record-club-pass");
      if (alertBox) { alertBox.hidden = true; alertBox.textContent = ""; }
      if (pass) pass.value = "";
      syncClubPass();
    });
    document.getElementById("record-auth").addEventListener("click", submitClubAuth);
    document.getElementById("record-club-pass").addEventListener("keydown", function (event) {
      if (event.key === "Enter") { event.preventDefault(); submitClubAuth(); }
    });
    document.getElementById("auth-root").addEventListener("click", function (event) {
      var login = event.target.closest("[data-login-account]");
      if (login) loginAs(login.getAttribute("data-login-account"), "#/");
      if (event.target.id === "auth-continue") {
        var member = findMember(state.userId);
        if (!member || member.accountStatus !== "email_pending") return;
        member.accountStatus = "dept_pending";
        member.updatedAt = stampNow();
        if (persistList("membersMode", KEYS.members, state.members)) location.hash = "#/pending";
      }
    });
    document.getElementById("auth-root").addEventListener("submit", function (event) {
      if (!event.target || event.target.id !== "auth-join") return;
      event.preventDefault();
      var alertBox = document.getElementById("auth-alert");
      var message = signupMember(event.target.elements.displayName.value);
      if (message && alertBox) {
        alertBox.hidden = false;
        alertBox.textContent = message;
      }
    });
    document.getElementById("clubs-root").addEventListener("click", function (event) {
      var join = event.target.closest("[data-join-club]");
      if (join) joinClub(join.getAttribute("data-join-club"));
      var cancel = event.target.closest("[data-cancel-request]");
      if (cancel) cancelRequest(cancel.getAttribute("data-cancel-request"));
      var leave = event.target.closest("[data-leave-club]");
      if (leave) leaveClub(leave.getAttribute("data-leave-club"));
      var decide = event.target.closest("[data-decide-join]");
      if (decide) decideJoin(decide.getAttribute("data-id"), decide.getAttribute("data-decide-join") === "approve");
      var end = event.target.closest("[data-end-member]");
      if (end) endMembership(end.getAttribute("data-end-member"));
    });
    document.getElementById("profile-root").addEventListener("click", function (event) {
      if (event.target && event.target.id === "account-leave") cloudDeleteAccount();
    });
    document.getElementById("profile-root").addEventListener("submit", function (event) {
      if (!event.target || event.target.id !== "profile-form") return;
      event.preventDefault();
      var message = saveProfileName(event.target);
      var alertBox = document.getElementById("profile-alert");
      if (message && alertBox) {
        alertBox.hidden = false;
        alertBox.textContent = message;
      }
    });
    document.getElementById("clubs-root").addEventListener("submit", function (event) {
      if (event.target.id === "club-register") {
        event.preventDefault();
        var message = registerClub(event.target);
        var alertBox = document.getElementById("club-register-alert");
        if (message && alertBox) { alertBox.hidden = false; alertBox.textContent = message; }
      }
      if (event.target.id === "club-edit") {
        event.preventDefault();
        var editMessage = saveClubInfo(event.target);
        var editAlert = document.getElementById("club-edit-alert");
        if (editMessage && editAlert) { editAlert.hidden = false; editAlert.textContent = editMessage; }
      }
      if (event.target.id === "leader-request") {
        event.preventDefault();
        requestLeader(event.target);
      }
    });
    document.getElementById("studio-main").addEventListener("change", function (event) {
      if (event.target.id === "studio-club") { studioClub = event.target.value; renderStudio(); }
    });
    document.getElementById("studio-main").addEventListener("click", function (event) {
      var memberBtn = event.target.closest("[data-member-action]");
      if (memberBtn) memberAdminAction(memberBtn.getAttribute("data-member-action"), memberBtn.getAttribute("data-id"));
      var clubBtn = event.target.closest("[data-club-action]");
      if (clubBtn) clubAdminAction(clubBtn.getAttribute("data-club-action"), clubBtn.getAttribute("data-id"));
      var closeBtn = event.target.closest("[data-club-close]");
      if (closeBtn) closeClub(closeBtn.getAttribute("data-club-close"));
      var boardEdit = event.target.closest("[data-board-edit]");
      if (boardEdit && isAdmin()) {
        var editId = boardEdit.getAttribute("data-board-edit");
        boardEditing[editId] = true;
        renderStudio();
        var editBox = document.querySelector('form[data-board-id="' + editId + '"] textarea');
        if (editBox) { editBox.focus(); editBox.setSelectionRange(editBox.value.length, editBox.value.length); }
        return;
      }
      if (event.target.closest("[data-board-fold]")) { boardDoneOpen = !boardDoneOpen; renderStudio(); }
      var logPill = event.target.closest("[data-log-filter]");
      if (logPill) { logFilter = logPill.getAttribute("data-log-filter"); logShown = 20; renderStudio(); return; }
      if (event.target.closest("[data-log-more]")) { logShown += 20; renderStudio(); return; }
      var logQaLink = event.target.closest("[data-log-qa]");
      if (logQaLink) { boardFocus = logQaLink.getAttribute("data-log-qa"); boardDoneOpen = true; }
    });
    document.getElementById("studio-main").addEventListener("change", function (event) {
      if (event.target.id !== "log-period") return;
      logPeriod = event.target.value;
      logShown = 20;
      renderStudio();
      var select = document.getElementById("log-period");
      if (select) select.focus();
    });
    document.getElementById("studio-main").addEventListener("input", function (event) {
      var boardForm = event.target.closest && event.target.closest("form[data-board-id]");
      if (boardForm) boardDrafts[boardForm.getAttribute("data-board-id")] = event.target.value;
    });
    document.getElementById("studio-main").addEventListener("submit", function (event) {
      if (event.target.id === "assign-leader") {
        event.preventDefault();
        assignLeader(event.target);
        return;
      }
      var boardId = event.target.getAttribute && event.target.getAttribute("data-board-id");
      if (!boardId) return;
      event.preventDefault();
      saveBoardAnswer(event.target);
    });
  }

  // =====================================================================
  // 실서비스 연결 (Supabase)
  //  - 로그인: Supabase Auth (가천대 메일 + 비밀번호)
  //  - 기록·저장·도움이 됐어요·운영기록: Supabase DB (권한은 DB의 RLS 규칙이 최종 판단)
  //  - 첨부파일: Supabase Storage 'attachments' 비공개 보관함
  //  - 동아리 활동 기록: 동아리 비밀번호 확인(join_club)한 동아리원만
  //  - Q&A, ASK PIP, 이용 안내 등 나머지는 아직 이 브라우저에만 저장된다.
  //  config.js(window.PINFINITE_SUPABASE)와 supabase-js가 없으면 예전 방식(브라우저 저장)으로 동작한다.
  // =====================================================================
  var cloud = {
    on: !!(window.supabase && typeof window.supabase.createClient === "function" &&
      window.PINFINITE_SUPABASE && window.PINFINITE_SUPABASE.url && window.PINFINITE_SUPABASE.key),
    client: null,
    user: null,
    profile: null,
    snap: {},
    logSnap: {},
    queue: Promise.resolve(),
    loadSeq: 0,
    failing: false,
    signingOut: false
  };
  if (cloud.on) {
    try {
      cloud.client = window.supabase.createClient(window.PINFINITE_SUPABASE.url, window.PINFINITE_SUPABASE.key);
    } catch (err) {
      cloud.on = false;
    }
  }
  window.PINFINITE_CLOUD = cloud;   // 개발자 도구에서 상태 확인용 (키 값은 들어 있지 않음)

  // 키 순서와 상관없이 같은 내용이면 같은 문자열이 되도록 정렬해서 비교한다.
  function canon(value) {
    if (Array.isArray(value)) return "[" + value.map(canon).join(",") + "]";
    if (value && typeof value === "object") {
      return "{" + Object.keys(value).filter(function (k) { return value[k] !== undefined; }).sort().map(function (k) {
        return JSON.stringify(k) + ":" + canon(value[k]);
      }).join(",") + "}";
    }
    return JSON.stringify(value === undefined ? null : value);
  }

  function cloudErrorText(err) {
    var msg = String(err && (err.message || err.error_description || err) || "");
    if (/row-level security|permission denied/i.test(msg)) return "이 작업을 할 권한이 없어요.";
    if (/Failed to fetch|NetworkError|network/i.test(msg)) return "인터넷 연결을 확인해 주세요.";
    if (/Invalid login credentials/i.test(msg)) return "메일 또는 비밀번호가 맞지 않아요.";
    if (/already registered|already been registered|User already exists/i.test(msg)) return "이미 가입된 메일이에요. 로그인해 주세요.";
    if (/Database error saving new user/i.test(msg)) return "가천대학교 메일(@gachon.ac.kr)로만 가입할 수 있어요.";
    if (/Password should be at least|weak password/i.test(msg)) return "비밀번호를 6자 이상으로 더 길게 정해 주세요.";
    if (/only request this after/i.test(msg)) return "60초 뒤에 다시 시도해 주세요.";
    if (/not authorized/i.test(msg)) return "이 메일로는 아직 인증번호를 보낼 수 없어요. 운영진에게 알려 주세요.";
    if (/Error sending/i.test(msg)) return "인증 메일을 보내지 못했어요. 운영진에게 알려 주세요.";
    if (/Token has expired|otp/i.test(msg)) return "인증번호가 틀렸거나 만료됐어요. 다시 확인해 주세요.";
    if (/rate limit|too many/i.test(msg)) return "요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.";
    if (/Email not confirmed/i.test(msg)) return "메일 인증이 아직 끝나지 않았어요. 받은 메일함을 확인해 주세요.";
    return msg || "알 수 없는 오류가 생겼어요.";
  }

  function cloudBanner(text) {
    var banner = document.getElementById("storage-banner");
    if (!banner) return;
    banner.hidden = !text;
    banner.textContent = text || "";
  }

  function cloudSetModes() {
    ["recordsMode", "bookmarksMode", "reactionsMode", "logsMode", "sessionMode", "membersMode", "membershipsMode"].forEach(function (key) {
      state[key] = "ok";
    });
  }

  function cloudLoad() {
    var seq = ++cloud.loadSeq;
    return cloud.client.auth.getSession().then(function (res) {
      var session = res && res.data ? res.data.session : null;
      cloud.user = session ? session.user : null;
      return cloud.user ? cloudLoadUser(seq) : cloudLoadGuest(seq);
    }).then(function () {
      if (seq === cloud.loadSeq) cloudBanner("");
    }).catch(function (err) {
      if (seq !== cloud.loadSeq) return;
      cloudBanner("서버에서 정보를 불러오지 못했어요. (" + cloudErrorText(err) + ") 새로고침해 주세요.");
    });
  }

  // 비로그인: 홈의 '최근 공개된 경험카드' 3장만 받는다 (원본·첨부파일 제외).
  function cloudLoadGuest(seq) {
    return cloud.client.rpc("home_cards").then(function (res) {
      if (seq !== cloud.loadSeq) return;
      if (res.error) throw res.error;
      var reactions = [];
      var records = (res.data || []).map(function (row) {
        var card = row.card || {};
        card.recordId = row.id;
        card.authorId = "";
        card.shareConsent = true;
        card.authorVerified = true;
        card.held = false;
        card.status = "approved";
        card.visibility = "department";
        card.attachments = [];
        for (var i = 0; i < Number(row.reactions || 0); i += 1) reactions.push({ recordId: row.id, authorId: "guest-" + i });
        return card;
      });
      cloud.profile = null;
      cloud.directory = null;
      cloud.clubStats = null;
      cloud.logTargets = null;
      cloud.snap = {};
      cloud.logSnap = {};
      state.userId = "";
      state.members = [];
      state.memberships = [];
      state.records = records;
      state.reactions = reactions;
      state.bookmarks = [];
      state.logs = [];
      cloudSetModes();
    });
  }

  function loadProfileRow(c, uid) {
    function plain() {
      return c.from("profiles").select("id,nickname,role").eq("id", uid).maybeSingle().then(function (res) {
        return res.error ? { data: null, error: null } : res;
      }).catch(function () { return { data: null, error: null }; });
    }
    return c.from("profiles").select("id,nickname,role,member_kind").eq("id", uid).maybeSingle().then(function (res) {
      if (res.error) return plain();
      return res;
    }).catch(function () { return plain(); });
  }

  function cloudLoadBoard() {
    state.board = state.board || [];
    if (!cloud.on || !cloud.user) {
      state.board = [];
      state.boardMode = "ok";
      return Promise.resolve();
    }
    return cloud.client.from("qa_posts").select("*").order("created_at", { ascending: false }).then(function (res) {
      if (res.error) {
        state.board = [];
        state.boardMode = /qa_posts|schema cache|relation|PGRST/i.test(String(res.error.message || "")) ? "missing" : "unavailable";
        return;
      }
      state.board = res.data || [];
      state.boardMode = "ok";
    }).catch(function () {
      state.board = [];
      state.boardMode = "unavailable";
    });
  }

  // 질문 글 목록. 지도교수는 공개 질문만 본다.
  function boardPosts() {
    var list = state.board || [];
    return isSupervisor() ? list.filter(function (post) { return post.is_public !== false; }) : list;
  }
  function boardAnswered(post) { return !!String(post && post.answer || "").trim(); }
  // ASK PIP Q&A와 PIP STUDIO가 같이 쓰는 '관리자 답변' 블록
  function boardAnswerHtml(post) {
    return "<p><strong>관리자 답변</strong><br>" + esc(post.answer) + "</p>";
  }
  function boardPostHead(post, tools) {
    return '<article class="qa-board-item" data-post-id="' + esc(post.id) + '"><p class="exp-meta">' + esc(post.nickname || "회원") + " · " + esc(formatDate(post.created_at)) + (post.is_public === false ? ' · <span class="qa-private">비공개</span>' : "") + (tools || "") + "</p><p>" + esc(post.body) + "</p>";
  }
  function boardAdminItem(post, canAnswer) {
    var id = esc(post.id);
    var head = boardPostHead(post);
    var answered = boardAnswered(post);
    if (canAnswer && (!answered || boardEditing[post.id])) {
      var value = boardDrafts[post.id] !== undefined ? boardDrafts[post.id] : (post.answer || "");
      return head + '<form data-board-id="' + id + '"><label>답변<textarea name="answer" maxlength="4000">' + esc(value) + "</textarea></label>" +
        '<button class="btn btn-blue" type="submit">답변 저장</button><p class="form-alert" role="status" hidden></p></form></article>';
    }
    if (answered) {
      return head + '<div class="qa-answer-row"><div class="qa-answer-text">' + boardAnswerHtml(post) + "</div>" +
        (canAnswer ? '<button type="button" class="btn btn-line" data-board-edit="' + id + '">수정</button>' : "") + "</div></article>";
    }
    return head + '<p class="muted">답변 대기</p></article>';
  }

  function boardAdminHtml() {
    if (state.boardMode === "missing") {
      return '<article class="review-card"><h1>Q&A 답변</h1><p>Supabase에서 04_update.sql을 실행하면 학생 질문이 여기에 나타납니다.</p></article>';
    }
    var posts = boardPosts();
    var canAnswer = isAdmin();
    var votes = posts.map(function(p){return /^\[PIP 평가 · (도움|정보 부족|부정확한 답변|어려운 설명|기타)\]/.exec(p.body);}).filter(Boolean);
    var summary = votes.length ? '<p>불러온 Q&amp;A 중 PIP 평가 ' + votes.length + '건 · ' + ["도움","정보 부족","부정확한 답변","어려운 설명","기타"].map(function(v){return v + " " + votes.filter(function(m){return m[1] === v;}).length + "건";}).join(" · ") + '</p>' : "";
    var waiting = posts.filter(function (post) { return !boardAnswered(post); });
    var done = posts.filter(boardAnswered).map(function (post, i) { return { post: post, i: i }; }).sort(function (a, b) {
      var x = boardJustSaved.indexOf(a.post.id), y = boardJustSaved.indexOf(b.post.id);
      if (x !== -1 || y !== -1) return x === -1 ? 1 : y === -1 ? -1 : x - y;
      return a.i - b.i;
    }).map(function (item) { return item.post; });
    function list(items) {
      return '<div class="qa-board-list">' + items.map(function (post) { return boardAdminItem(post, canAnswer); }).join("") + "</div>";
    }
    return '<header class="studio-block"><h1>Q&A 답변</h1><p>학생 질문의 본문은 바꾸지 않고, 답변만 저장합니다.</p></header>' + summary +
      '<section class="qa-group"><h2 class="qa-group-title">답변 대기 <span class="tab-count">' + waiting.length + "</span></h2>" +
      (waiting.length ? list(waiting) : '<p class="empty">새 질문이 없어요.</p>') + "</section>" +
      '<section class="qa-group"><h2 class="qa-group-title"><button type="button" class="qa-fold" data-board-fold aria-expanded="' + (boardDoneOpen ? "true" : "false") + '">답변 완료 <span class="tab-count">' + done.length + '</span><span class="qa-fold-arrow" aria-hidden="true">' + (boardDoneOpen ? "▴" : "▾") + "</span></button></h2>" +
      (boardDoneOpen ? (done.length ? list(done) : '<p class="empty">답변 완료한 질문이 없어요.</p>') : "") + "</section>";
  }

  // 화면 아래쪽에 잠깐 떴다 사라지는 알림
  var toastTimer = null;
  function pipToast(text) {
    var box = document.getElementById("pip-toast");
    if (!box) {
      box = document.createElement("div");
      box.id = "pip-toast";
      box.className = "pip-toast";
      box.setAttribute("role", "status");
      document.body.appendChild(box);
    }
    box.textContent = text;
    box.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { box.classList.remove("is-on"); }, 3500);
  }

  function saveBoardAnswer(form) {
    if (!isAdmin()) return;   // 지도교수는 답변을 쓸 수 없다
    var id = form.getAttribute("data-board-id");
    var answer = String(form.elements.answer.value || "").trim();
    var note = form.querySelector(".form-alert");
    var button = form.querySelector("button");
    if (!answer) {
      if (note) { note.hidden = false; note.textContent = "답변을 입력해 주세요."; }
      return;
    }
    if (note) note.hidden = true;
    if (button) button.disabled = true;
    cloud.client.from("qa_posts").update({ answer: answer }).eq("id", id).select("*").maybeSingle().then(function (res) {
      if (res.error) throw res.error;
      if (!res.data) throw new Error("답변을 저장할 권한이 없어요.");
      return res.data;
    }).then(function (row) {
      state.board = (state.board || []).map(function (post) { return post.id === id ? row : post; });
      delete boardEditing[id];
      delete boardDrafts[id];
      boardJustSaved = [id].concat(boardJustSaved.filter(function (x) { return x !== id; }));
      // 질문 본문은 기록에 옮기지 않는다(비공개 질문일 수 있음). 화면에서 질문 번호로 찾아 보여 준다.
      state.logs.push({
        logId: nextLogId(), adminId: currentUser().authorId, recordId: "", targetType: "qa", targetId: id,
        action: "Q&A 답변", beforeStatus: "", afterStatus: "", reason: "", createdAt: new Date().toISOString()
      });
      persistLogs();
      renderStudio();
      pipToast("답변을 저장했어요");
    }, function () {
      if (button) button.disabled = false;
      pipToast("답변을 저장하지 못했어요. 다시 시도해 주세요.");
    });
  }

  function cloudLoadUser(seq) {
    var c = cloud.client;
    var uid = cloud.user.id;
    return Promise.all([
      loadProfileRow(c, uid),
      c.from("club_members").select("club_id,joined_at").eq("user_id", uid),
      c.from("records").select("id,data").order("updated_at", { ascending: false }),
      c.from("bookmarks").select("record_id,saved_at").eq("user_id", uid),
      c.from("reactions").select("user_id,record_id,created_at"),
      // 07_update.sql 전이면 함수가 없으므로, 실패해도 나머지는 보여 준다.
      c.rpc("anonymous_cards").then(function (res) { return res.error ? { data: [] } : res; }, function () { return { data: [] }; })
    ]).then(function (results) {
      if (seq !== cloud.loadSeq) return null;
      results.forEach(function (res) { if (res.error) throw res.error; });
      var email = cloud.user.email || "";
      var prof = results[0].data || { id: uid, nickname: email.split("@")[0], role: "student" };
      cloud.profile = prof;
      var admin = prof.role === "admin";
      var supervisor = prof.role === "supervisor";
      var now = stampNow();
      state.members = [{
        userId: uid, displayName: prof.nickname || email.split("@")[0] || "회원",
        role: admin ? "admin" : supervisor ? "supervisor" : "student", accountStatus: "active", departmentId: "D01",
        duty: admin ? "운영 관리자" : supervisor ? "지도교수" : "", welcomed: true, rejectReason: "", email: email,
        createdAt: now, updatedAt: now
      }];
      state.memberships = (results[1].data || []).map(function (row) {
        return { membershipId: "C-" + row.club_id, userId: uid, clubId: row.club_id, role: "member", status: "active", startedAt: row.joined_at };
      });
      cloud.snap = {};
      state.records = (results[2].data || []).map(function (row) {
        var data = row.data || {};
        data.recordId = row.id;
        cloud.snap[row.id] = canon(data);
        return data;
      });
      (results[5].data || []).forEach(function (row) {
        if (cloud.snap[row.id]) return;           // 관리자처럼 원본을 이미 받은 경우
        var data = row.card || {};
        data.recordId = row.id;
        data.authorId = "";
        data.anonymous = true;
        if (supervisor) {                          // 지도교수는 검토 대기 카드도 받으므로, 서버가 준 실제 값을 쓴다
          data.shareConsent = data.shareConsent === true;
          data.authorVerified = data.authorVerified === true;
          data.rightsConfirmed = data.rightsConfirmed === true;
        } else {
          data.shareConsent = true;
          data.authorVerified = true;
        }
        data.attachments = [];
        cloud.snap[row.id] = canon(data);          // 다시 저장하지 않도록 함께 기억
        state.records.push(data);
      });
      state.bookmarks = (results[3].data || []).map(function (row) {
        return { recordId: row.record_id, authorId: uid, savedAt: row.saved_at };
      });
      state.reactions = (results[4].data || []).map(function (row) {
        return { recordId: row.record_id, authorId: row.user_id, createdAt: row.created_at };
      });
      state.userId = uid;
      cloudSetModes();
      // 회원관리 목록은 관리자·지도교수만 요청한다. (DB 함수도 그 두 역할에게만 내용을 준다)
      var directoryJob = Promise.resolve();
      var clubJob = Promise.resolve();
      cloud.directory = null;
      cloud.clubStats = null;
      cloud.logTargets = null;
      var targetJob = Promise.resolve();
      if (admin || supervisor) {
        targetJob = loadLogTargets().then(function (map) { if (seq === cloud.loadSeq) cloud.logTargets = map; });
        directoryJob = c.rpc("member_directory").then(function (res) {
          if (seq === cloud.loadSeq) cloud.directory = res.error ? null : (res.data || []);
        }, function () { cloud.directory = null; });
        clubJob = loadClubStats().then(function (rows) { if (seq === cloud.loadSeq) cloud.clubStats = rows; });
      }
      var logsJob = Promise.resolve();
      if (!admin && !supervisor) { state.logs = []; cloud.logSnap = {}; }
      else {
        logsJob = c.from("admin_logs").select("id,admin_id,data").order("created_at", { ascending: true }).then(function (res) {
          if (seq !== cloud.loadSeq) return;
          if (res.error) throw res.error;
          cloud.logSnap = {};
          state.logs = (res.data || []).map(function (row) {
            var log = row.data || {};
            log.logId = row.id;
            if (row.admin_id) log.adminId = row.admin_id;
            cloud.logSnap[row.id] = true;
            return log;
          });
        });
      }
      return Promise.all([logsJob, cloudLoadBoard(), directoryJob, clubJob, targetJob]);
    });
  }

  // ----- 저장: 바뀐 기록만 골라 서버에 보낸다 (순서대로 한 건씩) -----
  function cloudSyncRecords() {
    if (!cloud.user) return false;
    if (isSupervisor()) return true;   // 지도교수는 서버에 기록을 쓰지 않는다
    var current = {};
    state.records.forEach(function (record) { if (record && record.recordId) current[record.recordId] = record; });
    var jobs = [];
    Object.keys(current).forEach(function (id) {
      if (current[id].anonymous === true && !current[id].authorId) return;   // 남의 익명 카드는 읽기 전용
      var text = canon(current[id]);
      if (!Object.prototype.hasOwnProperty.call(cloud.snap, id)) jobs.push({ kind: "insert", id: id, text: text });
      else if (cloud.snap[id] !== text) jobs.push({ kind: "update", id: id, text: text });
    });
    Object.keys(cloud.snap).forEach(function (id) {
      if (!current[id]) jobs.push({ kind: "delete", id: id });
    });
    jobs.forEach(function (job) {
      if (job.kind === "delete") delete cloud.snap[job.id];
      else cloud.snap[job.id] = job.text;
      cloud.queue = cloud.queue.then(function () { return cloudRunJob(job); });
    });
    return true;
  }

  function cloudRunJob(job) {
    if (cloud.failing) return null;
    var table = cloud.client.from("records");
    var req;
    if (job.kind === "delete") req = table.delete().eq("id", job.id);
    else if (job.kind === "insert") req = table.insert({ id: job.id, data: JSON.parse(job.text) }).select("id,data").single();
    else req = table.update({ data: JSON.parse(job.text) }).eq("id", job.id).select("id,data").maybeSingle();
    return req.then(function (res) {
      if (res.error) throw res.error;
      if (job.kind === "update" && !res.data) throw new Error("이 기록을 바꿀 권한이 없거나 기록이 없어요.");
      if (job.kind !== "delete" && res.data && cloud.snap[job.id] === job.text) cloudApplyRow(res.data);
    }).catch(cloudWriteFailed);
  }

  // 서버가 정리한 값(작성자, 상태 등)으로 화면의 기록을 맞춘다.
  function cloudApplyRow(row) {
    var record = findRecord(row.id);
    if (!record) return;
    var data = row.data || {};
    data.recordId = row.id;
    var before = canon(record);
    var after = canon(data);
    cloud.snap[row.id] = after;
    if (before === after) return;
    Object.keys(record).forEach(function (key) { delete record[key]; });
    Object.keys(data).forEach(function (key) { record[key] = data[key]; });
    render();
  }

  function cloudWriteFailed(err) {
    if (cloud.failing) return;
    cloud.failing = true;
    window.alert("서버에 저장하지 못했어요.\n" + cloudErrorText(err) + "\n\n서버에 저장된 내용으로 다시 불러올게요.");
    cloud.queue = Promise.resolve();
    cloudLoad().then(function () {
      cloud.failing = false;
      render();
    });
  }

  function cloudSyncLogs() {
    if (!cloud.user) return false;
    if (isSupervisor()) return true;
    state.logs.forEach(function (log) {
      if (!log || !log.logId || cloud.logSnap[log.logId]) return;
      cloud.logSnap[log.logId] = true;
      var copy = JSON.parse(JSON.stringify(log));
      cloud.queue = cloud.queue.then(function () {
        return cloud.client.from("admin_logs").insert({ id: copy.logId, data: copy }).then(function (res) {
          if (res.error) throw res.error;
        }).catch(cloudWriteFailed);
      });
    });
    return true;
  }

  function cloudToggleBookmark(id, on, before) {
    var table = cloud.client.from("bookmarks");
    var req = on ? table.insert({ record_id: id }) : table.delete().eq("user_id", cloud.user.id).eq("record_id", id);
    req.then(function (res) {
      if (res.error) throw res.error;
    }).catch(function (err) {
      state.bookmarks = before;
      window.alert("저장하지 못했어요. " + cloudErrorText(err));
      render();
    });
  }

  function cloudToggleReaction(id, on, before) {
    var table = cloud.client.from("reactions");
    var req = on ? table.insert({ record_id: id }) : table.delete().eq("user_id", cloud.user.id).eq("record_id", id);
    req.then(function (res) {
      if (res.error) throw res.error;
    }).catch(function (err) {
      state.reactions = before;
      window.alert("도움이 됐어요를 저장하지 못했어요. " + cloudErrorText(err));
      render();
    });
  }

  function cloudOpenFile(recordId, fileId, note) {
    function fail(text) {
      if (!note) { window.alert(text); return; }
      note.hidden = false;
      note.textContent = text;
    }
    var record = findRecord(recordId);
    var meta = record && (record.attachments || []).filter(function (item) { return item && item.fileId === fileId; })[0];
    if (!record || !meta || !meta.stored) { fail("보관한 파일을 찾지 못했어요."); return; }
    var path = meta.path || (record.authorId + "/" + recordId + "/" + fileId);
    cloud.client.storage.from("attachments").download(path).then(function (res) {
      if (res.error || !res.data) throw res.error || new Error("no file");
      var url = URL.createObjectURL(res.data);
      var link = document.createElement("a");
      link.href = url;
      link.download = meta.name || "file";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    }).catch(function (err) {
      fail("파일을 열지 못했어요. " + cloudErrorText(err));
    });
  }

  // ----- 로그인 / 회원가입 / 로그아웃 -----
  function cloudAfterLogin(next) {
    clearAccountUi();
    return cloudLoad().then(function () {
      closeMenus();
      var destination = next || "#/";
      if (location.hash === destination) render();
      else location.hash = destination;
    });
  }

  function cloudLogout() {
    clearAccountUi();
    clearSignup();
    closeMenus();
    cloud.signingOut = true;
    state.userId = "";
    state.records = [];
    state.bookmarks = [];
    cloud.client.auth.signOut().catch(function () { return null; }).then(function () {
      return cloudLoad();
    }).then(function () {
      cloud.signingOut = false;
      if (location.hash === "#/logout") render();
      else location.hash = "#/logout";
    });
  }

  function cloudRenderAuth(root, mode, route) {
    var nextTarget = safeNext(route.params.get("next"));
    var nextSuffix = nextTarget ? "?next=" + encodeURIComponent(nextTarget) : "";
    if (mode === "join") { cloudRenderJoin(root, nextSuffix); return true; }
    if (mode === "logout") {
      if (currentUser().authorId && !cloud.signingOut) { cloudLogout(); return true; }
      root.innerHTML = authShell("See you soon.", "로그아웃했어요.",
        '<article class="flow-card"><p>기록은 서버에 저장되어 있어요. 다시 로그인하면 어느 기기에서든 이어서 볼 수 있어요.</p><p><a class="btn btn-blue" href="#/login">다시 로그인</a></p></article>');
      return true;
    }
    if (mode === "reset") {
      root.innerHTML = authShell("Forgot password?", "비밀번호를 잊었나요?",
        '<article class="flow-card"><p>지금은 비밀번호 재설정 메일을 보내지 않아요. 운영 관리자에게 문의해 주세요.</p><p><a class="btn btn-line" href="#/login">로그인으로</a></p></article>');
      return true;
    }
    if (mode === "login" || !mode) {
      root.innerHTML = authShell("Welcome back!", "다시 만나서 반가워요.",
        '<form id="auth-login" class="flow-card" novalidate><p id="auth-alert" class="form-alert" role="alert" hidden></p>' +
        '<label><span>가천대 메일</span><input name="email" type="email" autocomplete="email" placeholder="example@gachon.ac.kr"></label>' +
        '<label><span>비밀번호</span><input name="password" type="password" autocomplete="current-password"></label>' +
        '<p class="field-hint">가천대 포털이나 다른 사이트와 다른 비밀번호를 써주세요. 같은 비밀번호를 쓰면 브라우저가 경고를 띄울 수 있어요.</p>' +
        '<button class="btn btn-blue" type="submit">로그인</button></form>' +
        '<p>처음이신가요? <a href="#/join' + esc(nextSuffix) + '">회원가입</a> · <a href="#/reset">비밀번호를 잊었어요</a></p>');
      return true;
    }
    return false;
  }

  function cloudAuthAlert(text) {
    var box = document.getElementById("auth-alert");
    if (!box) { window.alert(text); return; }
    box.hidden = !text;
    box.textContent = text || "";
  }

  // ----- 회원가입 3단계: ① 메일·비밀번호 ② 인증번호 ③ 닉네임·동아리 -----
  var SIGNUP_KEY = "p_infinite_signup_v1";   // 비밀번호는 저장하지 않는다
  var signup = { password: "", timer: null };

  function signupPending() {
    return !!(cloud.user && (cloud.user.user_metadata || {}).onboarding === "pending");
  }
  function readSignup() {
    try { return JSON.parse(sessionStorage.getItem(SIGNUP_KEY) || "null") || {}; } catch (e) { return {}; }
  }
  function saveSignup(data) { try { sessionStorage.setItem(SIGNUP_KEY, JSON.stringify(data)); } catch (e) {} }
  function clearSignup() {
    signup.password = "";
    try { sessionStorage.removeItem(SIGNUP_KEY); } catch (e) {}
  }

  function cloudRenderJoin(root, nextSuffix) {
    var saved = readSignup();
    var alertLine = '<p id="auth-alert" class="form-alert" role="alert" hidden></p>';
    if (signupPending()) {
      root.innerHTML = authShell("Almost there!", "3/3 · 마지막으로 닉네임과 동아리를 알려 주세요.",
        '<form id="auth-profile" class="flow-card" novalidate>' + alertLine +
        '<label><span>닉네임 <span class="req">필수</span></span><input name="nickname" type="text" maxlength="30" autocomplete="nickname"></label>' +
        '<p class="field-hint">경험카드에는 실명 대신 닉네임이 표시돼요.</p>' +
        '<fieldset class="member-choice"><legend>동아리원이신가요?</legend>' +
        '<label><input type="radio" name="isMember" value="yes"> 예</label>' +
        '<label><input type="radio" name="isMember" value="no"> 아니요</label></fieldset>' +
        '<div id="auth-club" hidden>' +
        '<label><span>동아리</span><select name="club"><option value="">동아리 선택</option>' +
        DEPT_CLUBS.map(function (c) { return '<option value="' + c.clubId + '">' + esc(c.label) + "</option>"; }).join("") +
        '</select></label>' +
        '<label><span>동아리 비밀번호</span><input name="clubPass" type="password" autocomplete="off"></label></div>' +
        '<p class="field-hint" id="auth-guest-note" hidden>동아리원이 아니면 기록 보기와 첨부파일 내려받기는 할 수 있지만, 기록 작성은 할 수 없어요. 나중에 비밀번호를 알아도 동아리원으로 바뀌지 않아요.</p>' +
        '<button class="btn btn-blue" type="submit">가입 완료</button></form>' +
        '<p><a href="#/logout">로그아웃</a></p>');
      return;
    }
    if (saved.email) {
      root.innerHTML = authShell("Check your mail!", "2/3 · 메일로 받은 6자리 번호를 입력해 주세요.",
        '<form id="auth-code" class="flow-card" novalidate>' + alertLine +
        "<p><strong>" + esc(saved.email) + "</strong> 로 인증번호를 보냈어요.</p>" +
        '<p class="field-hint">메일이 안 오면 스팸함을 확인해 주세요. 보낸 사람: P-INFINITE (pinfinite2026@gmail.com)</p>' +
        '<label><span>인증번호 6자리</span><input name="token" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label>' +
        '<button class="btn btn-blue" type="submit">확인</button>' +
        '<button class="btn btn-line" type="button" id="auth-resend">인증번호 다시 받기</button></form>' +
        '<p><button class="text-btn" type="button" id="auth-restart">메일 다시 입력하기</button></p>');
      resendTick();
      return;
    }
    root.innerHTML = authShell("Join us!", "1/3 · 가천대학교 메일로 가입해요.",
      '<form id="auth-signup" class="flow-card" novalidate>' + alertLine +
      '<label><span>가천대 메일 <span class="req">필수</span></span><input name="email" type="email" autocomplete="email" placeholder="example@gachon.ac.kr"></label>' +
      '<label><span>비밀번호 <span class="req">필수</span></span><input name="password" type="password" autocomplete="new-password" minlength="6"></label>' +
      '<p class="field-hint">6자 이상. 가천대 포털이나 다른 사이트와 다른 비밀번호를 써주세요. 같은 비밀번호를 쓰면 브라우저가 경고를 띄울 수 있어요.</p>' +
      '<label><span>비밀번호 확인 <span class="req">필수</span></span><input name="password2" type="password" autocomplete="new-password"></label>' +
      '<button class="btn btn-blue" type="submit">인증번호 받기</button></form>' +
      '<p>이미 가입했나요? <a href="#/login' + esc(nextSuffix) + '">로그인</a></p>');
  }

  // 다시 받기는 60초에 한 번
  function resendTick() {
    window.clearInterval(signup.timer);
    function paint() {
      var button = document.getElementById("auth-resend");
      if (!button) { window.clearInterval(signup.timer); return; }
      var left = Math.ceil(((readSignup().sentAt || 0) + 60000 - Date.now()) / 1000);
      button.disabled = left > 0;
      button.textContent = left > 0 ? "인증번호 다시 받기 (" + left + "초)" : "인증번호 다시 받기";
    }
    paint();
    signup.timer = window.setInterval(paint, 1000);
  }

  function resendCode() {
    var saved = readSignup();
    if (!saved.email || Date.now() - (saved.sentAt || 0) < 60000) return;
    saved.sentAt = Date.now();
    saveSignup(saved);
    resendTick();
    cloudAuthAlert("");
    cloud.client.auth.resend({ type: "signup", email: saved.email }).then(function (res) {
      if (res.error) throw res.error;
      cloudAuthAlert("인증번호를 다시 보냈어요.");
    }).catch(function (err) { cloudAuthAlert(cloudErrorText(err)); });
  }

  var OPERATOR_EMAIL = "pipsmanager90@gmail.com";   // 관리자 운영 전용 계정

  function cloudSubmitAuth(form) {
    var submit = form.querySelector('button[type="submit"]');
    var next = safeNext(parseRoute().params.get("next")) || readSignup().next || "";
    function fail(err) {
      submit.disabled = false;
      cloudAuthAlert(cloudErrorText(err));
    }
    function value(name) { return form.elements[name] ? String(form.elements[name].value || "").trim() : ""; }

    if (form.id === "auth-code") {
      var saved = readSignup();
      var token = value("token");
      if (!/^\d{6,8}$/.test(token)) { cloudAuthAlert("메일로 받은 숫자를 입력해 주세요."); return; }
      submit.disabled = true;
      cloudAuthAlert("");
      cloud.client.auth.verifyOtp({ email: saved.email, token: token, type: "email" }).then(function (res) {
        if (res.error) throw res.error;
        var user = res.data && res.data.user;
        var password = signup.password;
        signup.password = "";
        var steps = Promise.resolve();
        // 예전에 인증을 끝내지 않은 메일이라면, 3단계 표시와 이번에 정한 비밀번호를 다시 맞춘다.
        if (((user && user.user_metadata) || {}).onboarding !== "pending") {
          steps = steps.then(function () { return cloud.client.auth.updateUser({ data: { onboarding: "pending" } }); });
        }
        if (password) steps = steps.then(function () { return cloud.client.auth.updateUser({ password: password }); });
        return steps.then(function () {
          window.clearInterval(signup.timer);
          saveSignup({ next: next });
          return cloudAfterLogin("#/join");
        });
      }).catch(fail);
      return;
    }

    if (form.id === "auth-profile") {
      var nickname = value("nickname");
      var choice = form.querySelector('input[name="isMember"]:checked');
      var clubId = value("club");
      var clubPass = String(form.elements.clubPass.value || "");
      if (!nickname) { cloudAuthAlert("닉네임을 입력해 주세요."); return; }
      if (!choice) { cloudAuthAlert("동아리원인지 선택해 주세요."); return; }
      if (choice.value === "yes" && (!clubId || !clubPass)) { cloudAuthAlert("동아리를 고르고 비밀번호를 입력해 주세요."); return; }
      submit.disabled = true;
      cloudAuthAlert("");
      var joined = choice.value === "yes"
        ? cloud.client.rpc("join_club", { p_club: clubId, p_password: clubPass }).then(function (res) {
          if (res.error) throw res.error;
          if (res.data !== true) throw new Error("동아리 비밀번호가 일치하지 않아요.");
        })
        : cloud.client.rpc("declare_guest").then(function (res) {
          if (res.error && !/declare_guest|could not find|schema cache|PGRST202/i.test(String(res.error.message || res.error.code || ""))) throw res.error;
        });
      joined.then(function () {
        return cloud.client.from("profiles").update({ nickname: nickname }).eq("id", cloud.user.id);
      }).then(function (res) {
        if (res.error) throw res.error;
        return cloud.client.auth.updateUser({ data: { onboarding: "done", nickname: nickname } });
      }).then(function (res) {
        if (res.error) throw res.error;
        clearSignup();
        return cloudAfterLogin(next || "#/");
      }).catch(fail);
      return;
    }

    var email = value("email").toLowerCase();
    var password = String(form.elements.password.value || "");
    if (!email || !password) { cloudAuthAlert("메일과 비밀번호를 입력해 주세요."); return; }

    if (form.id === "auth-signup") {
      if (email !== OPERATOR_EMAIL && !/^[^@\s]+@gachon\.ac\.kr$/.test(email)) { cloudAuthAlert("가천대학교 메일(@gachon.ac.kr)로만 가입할 수 있어요."); return; }
      if (password.length < 6) { cloudAuthAlert("비밀번호는 6자 이상으로 정해 주세요."); return; }
      if (password !== form.elements.password2.value) { cloudAuthAlert("비밀번호 확인이 일치하지 않아요."); return; }
      submit.disabled = true;
      cloudAuthAlert("");
      cloud.client.auth.signUp({ email: email, password: password, options: { data: { onboarding: "pending" } } }).then(function (res) {
        if (res.error) throw res.error;
        var user = res.data && res.data.user;
        if (user && user.identities && !user.identities.length) throw new Error("User already registered");
        if (res.data && res.data.session) {          // 메일 인증이 꺼져 있으면 바로 3단계
          saveSignup({ next: next });
          return cloudAfterLogin("#/join");
        }
        signup.password = password;
        saveSignup({ email: email, next: next, sentAt: Date.now() });
        render();
      }).catch(fail);
      return;
    }

    submit.disabled = true;
    cloudAuthAlert("");
    cloud.client.auth.signInWithPassword({ email: email, password: password }).then(function (res) {
      if (res.error) throw res.error;
      clearSignup();
      return cloudAfterLogin(next || "#/");
    }).catch(function (err) {
      if (/Email not confirmed/i.test(String(err && err.message))) {   // 인증을 끝내지 않은 계정 → 2단계
        signup.password = password;
        saveSignup({ email: email, next: next, sentAt: 0 });
        location.hash = "#/join";
        window.setTimeout(resendCode, 300);
        return;
      }
      fail(err);
    });
  }

  // ----- 계정 설정 (닉네임) -----
  function cloudRenderProfile(root, user) {
    var member = {};
    var belong = "";
    var notice = "";
    try {
      member = findMember(user.authorId) || {};
      belong = affiliationText(user);
    } catch (err) {
      notice = "계정 정보 일부를 불러오지 못했어요.";
    }
    var email = member.email || (cloud.user && cloud.user.email) || "";
    if (!email) notice = notice || "계정 정보 일부를 불러오지 못했어요.";
    var admin = isStaff(user);
    root.innerHTML = '<header class="page-intro"><p class="kicker">ACCOUNT</p><h1>나의 계정</h1><p>' + esc(isSupervisor(user) ? "지도교수 계정" : admin ? "운영 관리자 계정" : "행정학과 학생 계정") + '</p></header>' +
      '<form id="profile-form" class="flow-card"><p id="profile-alert" class="form-alert" role="status"' + (notice ? "" : " hidden") + ">" + esc(notice) + "</p>" +
      '<p class="account-row"><span>이메일</span>' + esc(email) + '</p>' +
      '<p class="account-row"><span>소속</span>' + esc(belong) + '</p>' +
      '<label class="account-nick">닉네임<input type="text" name="displayName" maxlength="30" value="' + esc(member.displayName || "") + '"></label>' +
      '<p class="field-hint">새로 쓰는 경험카드의 작성자 칸에 이 닉네임이 들어가요. 회원 유형(학생·관리자)은 이 화면에서 바꿀 수 없어요.</p>' +
      (isSupervisor(user) ? '<p class="field-hint">지도교수 계정은 보기와 좋아요·저장만 할 수 있어요. 승인·수정 요청·공개 중단과 기록 작성은 할 수 없어요.</p>' : admin ? '<p class="field-hint">관리자 계정은 공개 승인·수정 요청·공개 중단만 할 수 있고, 기록 작성·저장·도움이 됐어요는 쓸 수 없어요.</p>' : "") +
      '<button class="btn btn-blue" type="submit">닉네임 저장</button></form>' +
      (admin ? "" : '<section class="flow-card"><h2>회원 탈퇴</h2><p>탈퇴하면 로그인 계정과 작성한 기록, 저장, 동아리 인증이 삭제되고 되돌릴 수 없어요.</p><button type="button" class="btn btn-line" id="account-leave">회원 탈퇴</button></section>');
  }

  function cloudDeleteAccount() {
    if (isStaff()) {
      window.alert(staffName() + " 계정은 이 화면에서 탈퇴할 수 없어요.");
      return;
    }
    if (!window.confirm("탈퇴하면 계정과 작성한 기록이 삭제되고 복구할 수 없어요. 탈퇴할까요?")) return;
    var button = document.getElementById("account-leave");
    if (button) button.disabled = true;
    cloud.client.rpc("delete_own_account").then(function (res) {
      if (res.error) throw res.error;
      clearAccountUi();
      state.userId = "";
      return cloud.client.auth.signOut().catch(function () { return null; });
    }).then(function () {
      location.hash = "#/";
      return cloudLoad();
    }).then(render).catch(function (err) {
      if (button) button.disabled = false;
      var missing = /delete_own_account|could not find|schema cache|PGRST202/i.test(String(err && (err.message || err.code) || ""));
      window.alert(missing
        ? "서버 설정 적용 후 사용 가능"
        : "탈퇴를 마치지 못했어요. " + cloudErrorText(err));
    });
  }

  function cloudSaveNickname(form) {
    var member = findMember(currentUser().authorId);
    if (!member) return "로그인 후 저장할 수 있어요.";
    var name = String(form.elements.displayName.value || "").trim();
    if (!name || name.length > 30) return "닉네임을 30자 안으로 입력해 주세요.";
    var button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    cloud.client.from("profiles").update({ nickname: name }).eq("id", member.userId).then(function (res) {
      if (res.error) throw res.error;
      member.displayName = name;
      if (cloud.profile) cloud.profile.nickname = name;
      render();
      var box = document.getElementById("profile-alert");
      if (box) { box.hidden = false; box.textContent = "닉네임을 저장했어요."; }
    }).catch(function (err) {
      if (button) button.disabled = false;
      var box = document.getElementById("profile-alert");
      if (box) { box.hidden = false; box.textContent = "저장하지 못했어요. " + cloudErrorText(err); }
    });
    return "";
  }

  function cloudBind() {
    var authRoot = document.getElementById("auth-root");
    if (authRoot) authRoot.addEventListener("submit", function (event) {
      var form = event.target;
      if (!form || !/^auth-(login|signup|code|profile)$/.test(form.id)) return;
      event.preventDefault();
      cloudSubmitAuth(form);
    });
    if (authRoot) authRoot.addEventListener("click", function (event) {
      if (event.target.closest("#auth-resend")) resendCode();
      if (event.target.closest("#auth-restart")) { clearSignup(); render(); }
    });
    if (authRoot) authRoot.addEventListener("change", function (event) {
      if (event.target.name !== "isMember") return;
      document.getElementById("auth-club").hidden = event.target.value !== "yes";
      document.getElementById("auth-guest-note").hidden = event.target.value !== "no";
    });
    cloud.client.auth.onAuthStateChange(function (eventName) {
      // 다른 탭에서 로그아웃했거나 로그인 유지 시간이 끝났을 때 화면을 맞춘다.
      if (eventName === "SIGNED_OUT" && !cloud.signingOut && state.userId) {
        clearAccountUi();
        cloudLoad().then(render);
      }
    });
  }

  // AI 초안: Supabase Edge Function "trace-draft". 로그인한 학생만 부른다.
  if (cloud.on) {
    window.PINFINITE_AI_DRAFT = function (payload) {
      if (!cloud.user || !canRecord()) return Promise.reject(new Error("login required"));
      return cloud.client.auth.getSession().then(function (got) {
        var token = got && got.data && got.data.session && got.data.session.access_token;
        if (!token) throw new Error("login required");
        return cloud.client.functions.invoke("trace-draft", { body: payload, headers: { Authorization: "Bearer " + token } });
      }).then(function (res) {
        if (res.error) throw res.error;
        return res.data;
      });
    };
  }

  function cloudStart() {
    // 예전에 이 브라우저에 남은 시연 데이터는 화면에 쓰지 않는다.
    state.userId = "";
    state.records = [];
    state.bookmarks = [];
    state.reactions = [];
    cloudBanner("정보를 불러오는 중이에요…");
    cloudBind();
    cloudLoad().then(render);
  }

  loadAll();
  bind();
  watchPasswords();
  if (cloud.on) cloudStart();
  else render();
})();
