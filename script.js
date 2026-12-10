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
    { authorId: "S01", groupId: "G01", groupName: "가상 정책연구학회", role: "student" },
    { authorId: "S02", groupId: "G01", groupName: "가상 정책연구학회", role: "student" },
    { authorId: "S03", groupId: "G02", groupName: "가상 행사기획팀", role: "student" },
    { authorId: "A01", groupId: "", groupName: "지식관리 담당자", role: "admin" },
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
    club: "우리 동아리",
    department: "행정학과 전체"
  };

  // V4: 활동 유형은 다섯 가지. 이전 기록의 유형 값은 저장된 그대로 두고 화면에서만 새 유형으로 묶는다.
  var NEW_CATEGORIES = ["공모전", "대외활동", "동아리 자체 활동", "학과 주체 및 연계 활동", "기타"];
  // V5: 개인 활동 기록은 4개, 동아리 활동 기록은 '동아리 자체 활동'을 맨 앞에 더해 5개.
  var PERSONAL_CATEGORIES = ["공모전", "대외활동", "학과 주체 및 연계 활동", "기타"];
  var CLUB_CATEGORIES = ["동아리 자체 활동", "공모전", "대외활동", "학과 주체 및 연계 활동", "기타"];
  var CATEGORIES = NEW_CATEGORIES.slice();
  var LEGACY_CATEGORY = {
    "동아리 내 자체활동": "동아리 자체 활동",
    "동아리 활동": "동아리 자체 활동",
    "동아리 운영 및 인수인계": "동아리 자체 활동",
    "인수인계 작성": "동아리 자체 활동",
    "학과 연계활동": "학과 주체 및 연계 활동",
    "학과 연계 활동": "학과 주체 및 연계 활동",
    "학과 활동": "학과 주체 및 연계 활동",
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

  // 예은이 제공 저장소의 원본 공통 양식. 학생 경험카드 및 개인 첨부와 구분.
  var ACTIVITY_TEMPLATE = {fileId:"LF01",title:"동아리 활동 기록지",category:"동아리 운영 및 인수인계",documentType:"동아리 활동 기록 양식",year:"2026",description:"활동 개요, 배경, 진행 과정, 결과, 시행착오 및 다음 기수에게 전달할 내용을 정리하는 양식입니다.",tags:["동아리","활동기록","인수인계","P-PASSPORT"],keywords:["인수인계서","활동 기록지","활동기록지","동아리 활동 기록지","양식"],filePath:"assets/library/행정학과_동아리_활동기록지.docx",registeredAt:"2026-12-10T00:49:55.000Z"};
  function templateCardHtml(){
    if(!canUseService())return "";
    var f=ACTIVITY_TEMPLATE;
    return '<article class="exp-card template-card"><span class="exp-tab">공통 양식 · DOCX</span><h3 class="exp-title">'+esc(f.title)+'</h3><p class="exp-meta">'+esc(f.category)+' · 팀 제작 양식</p><p class="exp-summary">'+esc(f.description)+'</p><div class="template-actions">'+templateDownloadHtml()+(canRecord()?'<a class="btn btn-line" href="#/once?mode=direct&scope=personal&category=handover&template=LF01">웹에서 작성</a>':'')+'</div></article>';
  }
  function templateDownloadHtml(){return '<a class="btn btn-line" data-template-download="LF01" href="'+esc(ACTIVITY_TEMPLATE.filePath)+'" download="행정학과_동아리_활동기록지.docx">원본 DOCX 다운로드</a>';}
  function templateMatches(params){
    if(!canUseService())return false;
    var cats=selectedValues(params,"cat"),tags=selectedValues(params,"tag"),q=(params.get("q")||"").trim().toLowerCase().replace(/\s+/g,"");
    return (!cats.length || cats.indexOf(ACTIVITY_TEMPLATE.category)!==-1 || cats.indexOf("인수인계 작성")!==-1) && tags.every(function(t){return ACTIVITY_TEMPLATE.tags.indexOf(t)!==-1;}) && (!q || [ACTIVITY_TEMPLATE.title,ACTIVITY_TEMPLATE.category,ACTIVITY_TEMPLATE.description].concat(ACTIVITY_TEMPLATE.keywords,ACTIVITY_TEMPLATE.tags).join(" ").toLowerCase().replace(/\s+/g,"").indexOf(q)!==-1);
  }
  // V4: 경험 정리 질문은 세 개, 모두 필수. situation(상황) 값은 지우지 않고 화면에서만 뺀다.
  var QUESTIONS = [
    ["action", "어떤 활동을 진행했나요?", "활동내역"],
    ["difficulty", "활동 중 어떤 어려움이 있었나요?", "어려움"],
    ["lesson", "활동을 통해 무엇을 배웠나요?", "배운 점"]
  ];
  var QUESTION_EXAMPLES = {
    action: "ex. 팀원들과 장흥군의 인구·주거 현황을 조사하고, 노후주택과 문학 자원을 연결한 ‘문학 창작 플랫폼’을 정책으로 제안했어요.",
    difficulty: "ex. 지역 자료가 여러 곳에 흩어져 있어 현황 조사에 시간이 오래 걸렸고, 팀원마다 다른 아이디어를 하나로 모으기 어려웠어요.",
    lesson: "ex. 지역의 약점도 다른 자원과 연결하면 강점이 될 수 있다는 걸 배웠고, 조사 단계에서 역할을 나누는 게 중요하다는 걸 알게 됐어요."
  };
  function answerText(record, key) {
    var value = String(record && record[key] || "").trim();
    // 이전 기록은 '어떤 활동'이 비어 있고 '상황'에만 내용이 있을 수 있다.
    if (!value && key === "action") value = String(record && record.situation || "").trim();
    return value;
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
  var onceRouteKey = "";
  var onceRemoved = [];
  var passportNotice = null;
  var archiveNotice = "";
  var studioNotice = null;
  var leaveTarget = "";
  var FILE_LIMIT = 8 * 1024 * 1024;

  function seedRecords() {
    return [
      {
        recordId: "X01",
        authorId: "S01",
        groupId: "G01",
        groupName: "가상 정책연구학회",
        title: "동아리 활동 기록",
        year: "2026",
        category: "동아리 활동",
        documentType: "직접 작성",
        originalContent: "가상 정책연구학회에서 한 학기 동안 읽은 자료와 회의에서 나눈 내용을 개인적으로 메모했다. 이 기록은 아직 비공개 초안이다.",
        source: "개인 메모",
        tags: ["동아리", "회의"],
        aiConsent: false,
        situation: "",
        difficulty: "",
        action: "",
        lesson: "",
        authorVerified: false,
        shareConsent: false,
        visibility: "private",
        status: "draft",
        createdAt: "2026-03-02T09:00:00.000Z",
        updatedAt: "2026-03-02T09:00:00.000Z"
      },
      {
        recordId: "X02",
        authorId: "S02",
        groupId: "G01",
        groupName: "가상 정책연구학회",
        title: "정책토론 준비 경험",
        year: "2026",
        category: "동아리 활동",
        documentType: "회의록",
        originalContent: "가상 정책연구학회 내부 토론을 앞두고 주제 정리와 역할 나누기를 회의록으로 남겼다.",
        source: "가상 정책연구학회 회의록",
        tags: ["토론", "동아리"],
        aiConsent: false,
        situation: "학기 중 내부 정책토론을 앞두고 자료가 여러 사람에게 흩어져 있었다.",
        difficulty: "어떤 자료를 먼저 읽어야 하는지 순서가 합의되어 있지 않았다.",
        action: "회의에서 읽을 자료의 순서와 발언 역할을 나누고 회의록에 적었다.",
        lesson: "토론 전에 읽을 순서와 역할을 한 장에 적어두면 다음 준비 시간이 줄어든다.",
        authorVerified: true,
        shareConsent: true,
        visibility: "club",
        status: "approved",
        createdAt: "2026-04-11T09:00:00.000Z",
        updatedAt: "2026-04-12T09:00:00.000Z"
      },
      {
        recordId: "X03",
        authorId: "S03",
        groupId: "G02",
        groupName: "가상 행사기획팀",
        title: "행사 운영 노하우",
        year: "2025",
        category: "동아리 운영 및 인수인계",
        documentType: "인수인계서",
        originalContent: "가상 행사기획팀의 작은 행사 준비 순서를 다음 운영을 위해 정리했다.",
        source: "가상 행사기획팀 인수인계 메모",
        tags: ["행사", "인수인계"],
        aiConsent: false,
        situation: "행사를 맡은 사람이 바뀌면서 준비 순서가 말로만 남아 있었다.",
        difficulty: "장소, 홍보, 당일 역할이 서로 다른 메모에 나뉘어 있었다.",
        action: "준비 순서를 행사 전, 당일, 행사 후로 나누어 한 기록에 모았다.",
        lesson: "역할이 바뀌기 전에 순서를 세 구간으로 남겨 두면 다음 사람이 같은 질문을 반복하지 않는다.",
        authorVerified: true,
        shareConsent: true,
        visibility: "department",
        status: "approved",
        createdAt: "2025-11-02T09:00:00.000Z",
        updatedAt: "2026-01-20T09:00:00.000Z"
      }
    ];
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

  function canUseService(user) {
    user = user || currentUser();
    return !!user.authorId && user.accountStatus === "active" && user.role !== "guest";
  }

  function canRecord(user) {
    user = user || currentUser();
    return user.accountStatus === "active" && user.role === "student";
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

  function formatDate(iso) {
    var date = new Date(iso);
    if (!iso || Number.isNaN(date.getTime())) return "미기록";
    return new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium" }).format(date);
  }

  function isLibraryVisible(record) {
    if (!record || record.held === true) return false;
    return record.visibility === "department" &&
      record.status === "approved" &&
      record.shareConsent === true &&
      record.authorVerified === true;
  }

  function canView(record, user) {
    user = user || currentUser();
    if (!record) return false;
    // V4: 학과 공개가 승인된 경험카드는 로그인하지 않아도 열람할 수 있다.
    if (!user.authorId && isLibraryVisible(record)) return true;
    if (!canUseService(user)) return false;
    if (record.held === true) return record.authorId === user.authorId;
    if (record.authorId === user.authorId) return true;
    if (record.shareConsent !== true || record.authorVerified !== true || record.status !== "approved") return false;
    if (record.visibility === "department") return canUseService(user);
    if (record.visibility === "club") return isActiveMember(user.authorId, record.groupId);
    return false;
  }

  function publicRecords() {
    return state.records.filter(isLibraryVisible).sort(function (a, b) {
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
    if (state.recordsMode !== "ok") return false;
    var wrote = safeSet(KEYS.records, JSON.stringify(state.records));
    if (!wrote) state.recordsMode = "unavailable";
    showBanner();
    return wrote;
  }

  function persistLogs() {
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
    if (record.visibility === "club" && record.status === "approved" && record.shareConsent === true && record.authorVerified === true) return "동아리 공유";
    if (record.authorVerified === true && record.visibility === "private" && record.shareConsent !== true) return "개인 기록 완료";
    return "작성 중";
  }

  function shareOpen(record) {
    return record.visibility !== "private" || record.shareConsent === true;
  }

  function onceHref(record) {
    var mode = record.entryMode === "direct" || record.entryMode === "template" ? record.entryMode : "material";
    return "#/once?id=" + encodeURIComponent(record.recordId) + "&mode=" + mode;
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
    return group.groupId ? group.groupName : "개인 활동";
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
    return '<div class="card-actions">' + reactionHtml(record, withText) + bookmarkHtml(record, withText) + "</div>";
  }
  function toggleReaction(id){
    if(needLogin())return;
    var r=findRecord(id),me=currentUser().authorId;
    if(!canUseService()||!reactionVisible(r)||r.authorId===me||state.reactionsMode!=="ok")return;
    var before=state.reactions.slice(),on=before.some(function(x){return x.recordId===id&&x.authorId===me;});
    state.reactions=on?before.filter(function(x){return !(x.recordId===id&&x.authorId===me);}):before.concat([{recordId:id,authorId:me,createdAt:new Date().toISOString()}]);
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
    var name = String(record && record.materialAuthor || "").trim();
    if (name) return name;
    var member = findMember(record && record.authorId);
    return member ? member.displayName : "작성자 미기록";
  }
  function cardHtml(record) {
    var tags = Array.isArray(record.tags) ? record.tags.slice(0, 3) : [];
    var group = recordGroupLabel(record) || "개인 활동";
    return '<article class="exp-card" data-card-link="' + esc(record.recordId) + '">' +
      '<a class="exp-tab" href="' + libraryQuery(new URLSearchParams(), { cat: [normCategory(record.category) || "기타"] }) + '">' + esc(categoryLabel(record)) + "</a>" +
      '<a class="exp-title" href="#/card/' + esc(record.recordId) + '">' + esc(record.title) + "</a>" +
      '<p class="exp-meta">' + esc(group) + " · " + esc(record.year || "연도 미기록") + " · " + esc(authorLabel(record)) + "</p>" +
      '<dl class="exp-answers">' + QUESTIONS.map(function (item) {
        return "<div><dt>" + item[2] + "</dt><dd>" + esc(fieldText(answerText(record, item[0]))) + "</dd></div>";
      }).join("") + "</dl>" +
      '<div class="exp-foot"><ul class="tags">' +
      tags.map(function (tag) {
        return '<li><a href="' + libraryQuery(new URLSearchParams(), { tag: [tag] }) + '">#' + esc(tag) + "</a></li>";
      }).join("") +
      "</ul>" + cardActionsHtml(record, false) + "</div></article>";
  }

  function renderCards(target, records, emptyText) {
    if (!target) return;
    if (!records.length) {
      target.innerHTML = '<p class="empty">' + esc(emptyText) + "</p>";
      return;
    }
    target.innerHTML = records.map(function(r){return r && r.fileId === "LF01" ? templateCardHtml() : cardHtml(r);}).join("");
  }

  function parseRoute() {
    var raw = (location.hash || "#/").replace(/^#/, "");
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
    } else if (path === "/about") {
      view = "about"; nav = "home"; title = "서비스 소개";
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
      view = "profile"; title = "My Profile";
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
    document.querySelectorAll("#site-nav a[data-nav]").forEach(function (link) {
      if (link.getAttribute("data-nav") === nav && nav) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    var libBtn = document.getElementById("nav-library-btn");
    if (libBtn) libBtn.classList.toggle("is-current", nav === "library");
    var route = parseRoute();
    var club = route.view === "results" ? (route.params.get("club") || "") : "";
    document.querySelectorAll("#nav-library-menu a").forEach(function (link) {
      if (link.getAttribute("data-club") === club) link.setAttribute("aria-current", "page");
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
    var admin = isAdmin(user);
    var active = canUseService(user);
    var loggedIn = !!user.authorId;
    var whoText = loggedIn ? user.displayName : "방문자";
    document.getElementById("current-user").textContent = user.authorId || "방문자";
    document.getElementById("menu-user").textContent = whoText;
    var meta = document.getElementById("menu-meta");
    if (meta) meta.textContent = loggedIn ? memberTypeText(user) : "";
    var profileBox = document.getElementById("profile-box");
    var navLogin = document.getElementById("nav-login");
    if (profileBox) profileBox.hidden = !loggedIn;
    if (navLogin) navLogin.hidden = loggedIn;
    var archiveLink = document.getElementById("menu-archive");
    if (archiveLink) archiveLink.hidden = !(active && user.role === "student");
    var savedLink = document.getElementById("menu-saved");
    if (savedLink) savedLink.hidden = !(active && user.role === "student");
    var clubsLink = document.getElementById("menu-clubs");
    if (clubsLink) clubsLink.hidden = !(active && user.role === "student");
    var facultyLink = document.getElementById("menu-faculty");
    if (facultyLink) facultyLink.hidden = !(active && user.role === "professor");
    var profileLink = document.getElementById("menu-profile");
    if (profileLink) profileLink.hidden = !loggedIn;
    var who = document.getElementById("studio-who");
    if (who) who.textContent = loggedIn ? (user.displayName + (user.duty && user.duty !== user.displayName ? " · " + user.duty : "")) : "방문자";
    var footerStudio = document.getElementById("footer-studio");
    if (footerStudio) footerStudio.hidden = true;
    var navStudio = document.getElementById("nav-studio");
    if (navStudio) navStudio.hidden = !admin;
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
    var studioMenu = document.getElementById("studio-user-menu");
    var studioBtn = document.getElementById("studio-user-btn");
    if (studioMenu) studioMenu.hidden = true;
    if (studioBtn) studioBtn.setAttribute("aria-expanded", "false");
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
      publicRecords().slice(0, 3),
      "아직 학과에 공개된 경험카드가 없습니다."
    );
  }

  function selectedValues(params, key) {
    return params.getAll(key).map(function (value) { return String(value || "").trim(); }).filter(Boolean);
  }

  function libraryQuery(params, changes) {
    changes = changes || {};
    var next = new URLSearchParams();
    ["q", "sort", "club"].forEach(function (key) {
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
    var cats = selectedValues(params, "cat");
    var tags = selectedValues(params, "tag");
    var club = params.get("club") || "";
    var list = publicRecords().filter(function (record) {
      // V5: 기록 유형(개인 활동 / 동아리 활동) → 동아리(너울 / WHY NOT / 행아웃) 순서로 좁힌다.
      if (club === "personal" && record.groupId) return false;
      if (club === "clubs" && !record.groupId) return false;
      if (club && club !== "personal" && club !== "clubs" && record.groupId !== club) return false;
      if (cats.length && cats.indexOf(normCategory(record.category)) === -1) return false;
      var recordTags = Array.isArray(record.tags) ? record.tags : [];
      if (tags.length && tags.some(function (tag) { return recordTags.indexOf(tag) === -1; })) return false;
      if (!q) return true;
      var hay = [
        record.recordId, record.title, recordGroupLabel(record), record.year, record.category,
        answerText(record, "action"), record.difficulty, record.lesson, record.source, authorLabel(record)
      ].concat(recordTags).join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    if (params.get("sort") === "old") list.reverse();
    return list;
  }

  function renderResults(params) {
    var input = document.getElementById("result-q");
    input.value = params.get("q") || "";
    var chosenCats = selectedValues(params, "cat");
    var chosenTags = selectedValues(params, "tag");
    var queryText = (params.get("q") || "").trim();
    var chosenClub = params.get("club") || "";
    if (chosenClub && chosenClub !== "personal" && chosenClub !== "clubs" && !clubShortLabel(chosenClub)) chosenClub = "";
    var clubName = chosenClub === "personal" ? "개인 활동" : (chosenClub === "clubs" ? "동아리 활동" : clubShortLabel(chosenClub));
    var filtered = chosenCats.length || chosenTags.length || queryText || chosenClub;
    var matches = searchPool(params);
    document.getElementById("result-title").textContent = clubName ? clubName + " 라이브러리" : "경험카드 라이브러리";
    var scope = chosenClub === "personal" ? "personal" : (chosenClub ? "clubs" : "");
    var pool = publicRecords();
    function countOf(fn) { return pool.filter(fn).length; }
    function sideLink(href, label, on, n, extraClass) {
      return '<a class="' + (extraClass || "") + '" href="' + href + '"' + (on ? ' aria-current="true"' : "") + "><span>" + esc(label) + "</span>" +
        (typeof n === "number" ? '<span class="side-count">' + n + "</span>" : "") + "</a>";
    }
    // 기록 유형을 바꾸면 그 유형에 없는 활동 유형 선택은 풀어 준다.
    var clubBox = document.getElementById("side-clubs");
    var html = sideLink(libraryQuery(params, { club: "", cat: [] }), "전체", !chosenClub, pool.length) +
      sideLink(libraryQuery(params, { club: "personal", cat: [] }), "개인 활동", chosenClub === "personal", countOf(function (r) { return !r.groupId; })) +
      sideLink(libraryQuery(params, { club: "clubs", cat: [] }), "동아리 활동", chosenClub === "clubs", countOf(function (r) { return !!r.groupId; }), "side-parent" + (scope === "clubs" ? " is-open" : ""));
    if (scope === "clubs") {
      html += '<div class="side-sub" role="group" aria-label="동아리">' + DEPT_CLUBS.map(function (c) {
        return sideLink(libraryQuery(params, { club: c.clubId }), c.label, chosenClub === c.clubId, countOf(function (r) { return r.groupId === c.clubId; }));
      }).join("") + "</div>";
    }
    clubBox.innerHTML = html;
    document.getElementById("result-count").textContent = (filtered ? "검색 결과 " : "전체 ") + matches.length + "개";
    document.getElementById("result-sort").value = params.get("sort") === "old" ? "old" : "new";

    var catList = scope === "personal" ? PERSONAL_CATEGORIES : (scope === "clubs" ? CLUB_CATEGORIES : NEW_CATEGORIES);
    document.getElementById("side-cat-hint").textContent = scope === "personal" ? "개인 활동 기준" : (scope === "clubs" ? "동아리 활동 기준" : "전체 기준");
    var cats = document.getElementById("side-cats");
    cats.innerHTML = sideLink(libraryQuery(params, { cat: [] }), "전체", !chosenCats.length) +
      catList.map(function (cat) {
        return sideLink(libraryQuery(params, { cat: toggleValue(chosenCats, cat) }), cat, chosenCats.indexOf(cat) !== -1);
      }).join("");

    var tagSet = [];
    publicRecords().forEach(function (record) {
      (record.tags || []).forEach(function (tag) {
        if (tagSet.indexOf(tag) === -1) tagSet.push(tag);
      });
    });
    var tagBox = document.getElementById("side-tags");
    tagBox.innerHTML = tagSet.length
      ? tagSet.map(function (tag) {
        var on = chosenTags.indexOf(tag) !== -1;
        return '<a href="' + libraryQuery(params, { tag: toggleValue(chosenTags, tag) }) + '"' +
          (on ? ' aria-current="page"' : "") + ">#" + esc(tag) + "</a>";
      }).join("")
      : '<span class="muted">공개 카드의 태그가 없습니다.</span>';

    var chips = [];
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
    renderCards(list, slice, "해당하는 학과 공개 경험카드가 없습니다.");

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
    var record = /^X\d+$/.test(id) ? findRecord(id) : null;
    if (!record) {
      root.innerHTML = '<a class="back-link" href="#/library">← Library</a><div class="paper-doc"><h1>없는 경험카드입니다.</h1><p>번호가 없거나 이 브라우저에 저장되어 있지 않습니다.</p></div>';
      return;
    }
    var user = currentUser();
    if (!canView(record, user)) {
      root.innerHTML = '<a class="back-link" href="#/library">← Library</a><div class="paper-doc"><h1>이 경험카드는 열려 있지 않습니다.</h1><p>' + "이 기록은 지금 가상 사용자의 열람 범위 밖에 있습니다. 공개 범위는 모의 권한입니다.</p></div>";
      return;
    }
    // V5: 기록카드 상세는 활동내역 / 어려움 / 배운 점 세 가지만. 기록 상태·원본·검토 의견은
    // 공개 요청 전 마지막 단계(P-PASSPORT)와 '내 기록'에서 확인한다.
    var owner = record.authorId === user.authorId;
    var tags = Array.isArray(record.tags) ? record.tags.filter(Boolean) : [];
    var tagHtml = tags.length
      ? '<ul class="tags detail-tag-list">' + tags.map(function (tag) {
        return '<li><a href="' + libraryQuery(new URLSearchParams(), { tag: [tag] }) + '">#' + esc(tag) + "</a></li>";
      }).join("") + "</ul>"
      : "";
    var files = storedFiles(record);
    var fileHtml = "";
    if (files.length && (owner || record.fileShareConsent === true)) {
      fileHtml = canDownloadFiles(record, user)
        ? '<div class="detail-files">' + files.map(function (file) {
          return '<button type="button" class="text-btn" data-download-file="' + esc(file.fileId) + '" data-record="' + esc(record.recordId) + '">첨부파일 ' + esc(file.name) + " 내려받기</button>";
        }).join("") + '<span class="field-hint" id="detail-file-status" role="status"></span></div>'
        : '<p class="detail-files muted">첨부파일 ' + files.length + '개 · <a class="text-link" href="#/login?next=' + encodeURIComponent("#/card/" + record.recordId) + '">로그인</a> 후 내려받을 수 있어요.</p>';
    }
    var ownerLink = owner ? '<p class="detail-owner-link"><a class="text-link" href="#/passport?id=' + esc(record.recordId) + '">내 기록 관리 →</a></p>' : "";
    root.innerHTML =
      '<a class="back-link" href="' + (owner ? "#/archive?tab=mine" : "#/library/search") + '">' + (owner ? "← 나의 기록" : "← 라이브러리") + "</a>" +
      '<article class="paper-doc detail-card">' +
      '<div class="detail-head"><div><p class="kicker">' + esc(record.recordId) + "</p><h1>" + esc(record.title) + "</h1>" +
      '<p class="exp-meta">' + esc(recordGroupLabel(record) || "개인 활동") + " · " + esc(record.year || "연도 미기록") + " · " + esc(authorLabel(record)) + "</p></div>" +
      cardActionsHtml(record, true) + "</div>" +
      '<div class="meta-row"><a class="chip blue" href="' + libraryQuery(new URLSearchParams(), { cat: [normCategory(record.category) || "기타"] }) + '">' +
      esc(categoryLabel(record)) + "</a></div>" +
      QUESTIONS.map(function (item) {
        return '<section class="detail-section qa-block"><h2 class="qa-label">' + item[2] + "</h2><p>" + esc(fieldText(answerText(record, item[0]))) + "</p></section>";
      }).join("") +
      tagHtml + fileHtml + ownerLink +
      "</article>";
  }

  function ownRecords() {
    var me = currentUser().authorId;
    return state.records.filter(function (record) { return record.authorId === me; })
      .sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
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
      "개인 기록 완료": "personal",
      "동아리 공유": "club",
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
    if (phase === "private") return key === "writing" || key === "personal" || key === "held";
    if (phase === "mineonly") return key === "personal" || key === "held";
    if (phase === "share") return key === "club" || key === "pending" || key === "published" || key === "returned" || key === "stopped";
    if (phase === "public") return key === "club" || key === "published";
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
    var rawTab = params.get("tab") || "mine";
    var tab = rawTab === "saved" || rawTab === "questions" || rawTab === "answers" ? rawTab : "mine";
    var phase = params.get("phase") || "";
    if (!phase && tab === "mine") {
      if (rawTab === "private") phase = "private";
      else if (rawTab === "pending") phase = "pending";
      else if (rawTab === "public") phase = "public";
      else if (rawTab === "returned") phase = "returned";
    }
    return {
      tab: tab,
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
    var content = String(record.originalContent || "").trim();
    if (!title || !content) return onceHref(record);
    return "#/trace?id=" + encodeURIComponent(record.recordId);
  }

  function editHref(record) {
    if (!String(record.title || "").trim()) return onceHref(record);
    return "#/trace?id=" + encodeURIComponent(record.recordId);
  }

  function actionLink(href, label) {
    return '<a class="btn btn-line" href="' + href + '">' + label + "</a>";
  }

  function archiveActions(record) {
    var key = phaseKey(record);
    var id = esc(record.recordId);
    var edit = actionLink(editHref(record), "수정하기");
    var passport = actionLink("#/passport?id=" + id, key === "personal" ? "공개 설정" : "공개 관리");
    var buttons = [];
    if (key === "writing") {
      buttons.push(actionLink(continueHref(record), "이어 작성하기"));
    } else if (key === "personal") {
      buttons.push(edit, passport);
    } else if (key === "club" || key === "published") {
      buttons.push(edit, passport);
    } else if (key === "pending") {
      buttons.push(actionLink("#/card/" + id, "검토 상태 확인"));
      buttons.push('<button type="button" class="btn btn-line" data-withdraw="' + id + '">공개 요청 철회</button>');
    } else if (key === "returned") {
      buttons.push(actionLink("#/card/" + id, "검토 의견 확인"));
      buttons.push(edit);
    } else if (key === "stopped") {
      buttons.push(actionLink("#/card/" + id, "공개 중단 사유 확인"));
      buttons.push(edit);
    } else {
    }
    if (key !== "held") {
      if (hasPublicationHistory(record)) {
        buttons.push('<button type="button" class="btn btn-line" data-archive-hold="' + id + '">비공개 보관</button>');
      } else {
        buttons.push('<button type="button" class="btn btn-line" data-archive-delete="' + id + '">삭제</button>');
      }
    }
    if (!buttons.length) return "";
    var primary = buttons.shift();
    return primary + (buttons.length ? '<details class="record-manage"><summary>기록 관리</summary><div class="record-manage-actions">' + buttons.join("") + "</div></details>" : "");
  }

  function archiveCard(record, params) {
    var tags = Array.isArray(record.tags) ? record.tags.slice(0, 4) : [];
    var reason = String(record.reviewReason || record.reviewComment || "").trim();
    var key = phaseKey(record);
    var note = "";
    if ((key === "returned" || key === "stopped") && reason) {
      note = '<p class="review-note">' + (key === "stopped" ? "공개 중단 사유" : "검토 의견") + ": " + esc(reason) + "</p>";
    }
    return '<article class="exp-card archive-card">' +
      '<a class="exp-tab" href="' + archiveQuery(params, { tab: "mine", phase: "", cat: normCategory(record.category) }) + '">' + esc(categoryLabel(record)) + "</a>" +
      '<a class="exp-title" href="#/card/' + esc(record.recordId) + '">' + esc(record.title || "제목 미기록") + "</a>" +
      '<p class="exp-meta">' + esc(record.recordId) + " · " + esc(record.year || "연도 미기록") + " · " + esc(recordGroupLabel(record) || "소모임 미기록") + "</p>" +
      '<p class="exp-meta">' + esc(phaseLabel(record)) + " · 수정 " + esc(formatDate(record.updatedAt)) + "</p>" +
      (tags.length ? '<ul class="tags">' + tags.map(function (tag) {
        return '<li><a href="' + archiveQuery(params, { tab: "mine", phase: "", q: tag }) + '">#' + esc(tag) + "</a></li>";
      }).join("") + "</ul>" : "") +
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
    var tags = Array.isArray(record.tags) ? record.tags.slice(0, 4) : [];
    return '<article class="exp-card archive-card">' +
      '<a class="exp-tab" href="' + archiveQuery(params, { tab: "saved", cat: normCategory(record.category) }) + '">' + esc(categoryLabel(record)) + "</a>" +
      '<a class="exp-title" href="#/card/' + esc(record.recordId) + '">' + esc(record.title || "제목 미기록") + "</a>" +
      '<p class="exp-meta">' + esc(record.recordId) + " · " + esc(record.year || "연도 미기록") + " · " + esc(recordGroupLabel(record) || "소모임 미기록") + "</p>" +
      '<p class="exp-meta">저장 ' + esc(formatDate(item.savedAt)) + "</p>" +
      (tags.length ? '<ul class="tags">' + tags.map(function (tag) {
        return "<li>#" + esc(tag) + "</li>";
      }).join("") + "</ul>" : "") +
      '<div class="archive-actions">' +
      reactionHtml(record) + '<button type="button" class="btn btn-line" data-bookmark="' + esc(record.recordId) + '">북마크 취소</button></div></article>';
  }

  function emptyArchive(text, href, button, image) {
    return '<div class="archive-empty"><img src="' + image + '" alt="">' +
      "<p>" + esc(text) + '</p><a class="btn btn-yellow" href="' + href + '">' + button + "</a></div>";
  }

  function renderArchiveStats() {
    var mine = ownRecords();
    var saved = state.bookmarks.filter(function (item) { return item.authorId === currentUser().authorId; }).length;
    var items = [
      ["전체 기록", mine.length],
      ["작성 중", mine.filter(function (record) { return phaseKey(record) === "writing"; }).length],
      ["공개 기록", mine.filter(isOpenShare).length],
      ["저장한 카드", saved]
    ];
    // V5: 숫자 카드 대신 탭 이름 옆에 개수를 붙인다.
    var counts = { mine: mine.length, saved: saved };
    document.querySelectorAll("#archive-tabs a").forEach(function (link) {
      var tab = link.getAttribute("data-tab");
      var base = link.getAttribute("data-label") || link.textContent.replace(/\s*\d+$/, "");
      link.setAttribute("data-label", base);
      link.innerHTML = esc(base) + (Object.prototype.hasOwnProperty.call(counts, tab) ? ' <span class="tab-count">' + counts[tab] + "</span>" : "");
    });
    void items;
  }

  function renderArchive(params) {
    var ctx = archiveContext(params);
    renderArchiveStats();
    document.querySelectorAll("#archive-tabs a").forEach(function (link) {
      var name = link.getAttribute("data-tab");
      if (name === ctx.tab) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
      link.setAttribute("href", archiveQuery(params, { tab: name, phase: "" }));
    });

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
    document.getElementById("archive-new").hidden = ctx.tab !== "mine" || !ownRecords().length;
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
      phaseBox.innerHTML = "";
      var mineMarks = state.bookmarks.filter(function (item) {
        return item && item.authorId === currentUser().authorId;
      });
      if (state.bookmarksMode === "corrupt") {
        form.hidden = true;
        root.innerHTML = '<p class="empty">북마크 저장소를 읽지 못했습니다.</p>';
        return;
      }
      if (!mineMarks.length) {
        form.hidden = true;
        root.innerHTML = emptyArchive("아직 저장한 카드가 없어요.", "#/library", "라이브러리 둘러보기", "assets/pip-rest.png");
        return;
      }
      form.hidden = false;
      document.getElementById("archive-q").value = ctx.q;
      catSelect.value = CATEGORIES.indexOf(ctx.cat) === -1 ? "" : ctx.cat;
      sortSelect.innerHTML = '<option value="new">최근 저장순</option><option value="old">오래 저장순</option>';
      sortSelect.value = ctx.sort === "old" ? "old" : "new";
      var saved = mineMarks.filter(function (item) {
        var record = findRecord(item.recordId);
        if (!record || !canView(record, currentUser())) return !ctx.q && !ctx.cat;
        if (ctx.cat && normCategory(record.category) !== ctx.cat) return false;
        return textHits(record, ctx.q);
      }).sort(function (a, b) {
        var order = String(a.savedAt).localeCompare(String(b.savedAt));
        return ctx.sort === "old" ? order : -order;
      });
      root.innerHTML = saved.length
        ? '<div class="card-grid">' + saved.map(function (item) { return savedCard(item, params); }).join("") + "</div>"
        : '<p class="empty">해당하는 카드가 없습니다.</p>';
      return;
    }

    // V5: 상태는 네 가지로 묶는다. 공개 검토 대기·수정 요청·공개 중단은 각 기록의 상태 라벨로 보인다.
    var phases = [
      ["", "전체"],
      ["writing", "작성 중"],
      ["mineonly", "나만 보기"],
      ["share", "공개"]
    ];
    var mineAll = ownRecords();
    phaseBox.innerHTML = phases.map(function (item) {
      var on = ctx.phase === item[0];
      var n = mineAll.filter(function (record) { return phaseMatch(record, item[0]); }).length;
      return '<a href="' + archiveQuery(params, { tab: "mine", phase: item[0] }) + '"' +
        (on ? ' aria-current="page"' : "") + ">" + item[1] + ' <span class="tab-count">' + n + "</span></a>";
    }).join("");

    var mine = ownRecords();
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
    if (hasPublicationHistory(record)) {
      holdRecord(id);
      return;
    }
    if (!window.confirm("이 기록을 삭제할까요? 라이브러리와 내 기록에서 사라집니다.")) return;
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
    return record.fileShareConsent === true && record.shareConsent === true && record.authorVerified === true &&
      record.status === "approved" && record.held !== true && canUseService(user) && canView(record, user);
  }

  function attachmentText(record, owner) {
    var files = Array.isArray(record.attachments) ? record.attachments : [];
    if (!files.length) return "미기록";
    if (!owner) return "원본 파일은 작성자에게만 열려 있습니다.";
    return files.map(function (file) {
      return esc(file.name) + (file.stored ? " · 이 브라우저에 보관됨" : " · 보관되지 않음");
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
      if (record.reviewComment) {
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

  // V5: 미리보기에서 적지 않은 선택 항목은 빼고, 세 질문은 네모 라벨로 구분한다.
  // scope === "passport"(공개 요청 전 마지막 단계)는 원본까지 모두, 그 외에는 공개 카드 모양 그대로.
  function previewBlocks(record, scope) {
    function row(label, value) {
      value = String(value || "").trim();
      return value ? '<div class="preview-block"><h2>' + label + "</h2><p>" + esc(value) + "</p></div>" : "";
    }
    var full = scope === "passport";
    var html = row("활동명", record.title) +
      row("작성자", authorLabel(record)) +
      row("활동 유형", record.category ? categoryLabel(record) : "") +
      row("활동연도", record.year) +
      row("활동 단체", recordGroupLabel(record) || "개인 활동");
    if (full) html += row("활동 내용", record.originalContent);
    html += QUESTIONS.map(function (item) {
      return '<div class="preview-block qa-block"><h2 class="qa-label">' + item[2] + "</h2><p>" + esc(fieldText(answerText(record, item[0]))) + "</p></div>";
    }).join("");
    var tags = Array.isArray(record.tags) ? record.tags.filter(Boolean) : [];
    if (tags.length) html += '<div class="preview-block preview-tags"><p class="tag-line">' + esc(tagLine(tags)) + "</p></div>";
    if (full) {
      html += row("자료 출처", record.source);
      if (record.externalLink) html += '<div class="preview-block"><h2>관련 외부 링크</h2><p>' + externalLinkText(record, true) + "</p></div>";
      if ((record.attachments || []).length) html += '<div class="preview-block"><h2>첨부자료</h2><p>' + attachmentText(record, true) + "</p></div>";
    }
    return html;
  }

  function previewFromFields(record, fields) {
    var copy = cloneRecord(record);
    QUESTIONS.forEach(function (item) { copy[item[0]] = fields[item[0]]; });
    if (!fields.action) copy.situation = "";
    return previewBlocks(copy);
  }

  // V4: 세 질문 모두 필수. 이전 기록은 '상황'에만 적힌 내용도 '어떤 활동' 답으로 인정한다.
  function traceComplete(fields) {
    fields = fields || {};
    return QUESTIONS.every(function (item) { return !!answerText(fields, item[0]); });
  }
  function syncTraceRequired(form) {
    if (!form) return;
    var fields = traceFields(form);
    var n = QUESTIONS.filter(function (item) { return !!fields[item[0]]; }).length;
    document.getElementById("trace-next").disabled = n !== QUESTIONS.length;
    document.getElementById("trace-progress").textContent = "필수 질문 " + n + "/" + QUESTIONS.length + " 작성 완료";
  }
  function filledRow(label, value) {
    value = String(value || "").trim();
    return value ? infoRow(label, esc(value)) : "";
  }
  function formFieldsHtml(record) {
    var values = record.formFields || null;
    if (!values) return filledRow("활동 내용", record.originalContent);
    return TEMPLATE_DISPLAY_KEYS.filter(function (item) { return values[item[0]]; }).map(function (item) {
      return infoRow(item[1], esc(values[item[0]]));
    }).join("") || filledRow("활동 내용", record.originalContent);
  }
  function renderTrace(params) {
    var root = document.getElementById("trace-root");
    var id = params.get("id") || "";
    var record = findRecord(id);
    var user = currentUser();
    if (!record || record.authorId !== user.authorId) {
      root.innerHTML = '<div class="flow"><header class="flow-head"><p class="badge">P-TRACE</p><h1 class="script flow-title" lang="en">Beyond the record.</h1><p>정리할 내 기록을 고르세요.</p></header>' +
        recordLinks(ownRecords(), "아직 올린 활동자료가 없습니다. 기록 방법에서 먼저 남길 수 있습니다.") + "</div>";
      return;
    }
    var link = record.externalLink && /^https?:\/\//i.test(record.externalLink)
      ? '<a href="' + esc(record.externalLink) + '" rel="noopener noreferrer">' + esc(record.externalLink) + "</a>"
      : esc(fieldText(record.externalLink));
    root.innerHTML =
      '<div class="flow">' +
      stepperHtml(2, record.recordId) +
      '<div class="flow-head-row"><div><p class="badge">P-TRACE</p><h1 class="script flow-title" lang="en">Beyond the record.</h1><p>기록 속에 담긴 나만의 경험을 발견해 보세요.</p></div>' +
      '<img class="flow-pip" src="assets/pip-stand.png" alt="기록을 살펴보는 PIP"></div>' +
      '<form id="trace-form" data-id="' + esc(record.recordId) + '" novalidate>' +
      '<div class="trace-layout"><article class="flow-card"><h2>기존 활동 기록</h2>' +
      // V5: 적지 않은 항목은 '미기록'으로 남기지 않고 아예 보여 주지 않는다.
      filledRow("활동명", record.title) +
      filledRow("활동 유형", record.category ? categoryLabel(record) : "") +
      filledRow("활동연도", record.year) +
      filledRow("활동 단체", recordGroupLabel(record)) +
      formFieldsHtml(record) +
      filledRow("자료 출처", record.source) +
      (record.externalLink ? infoRow("관련 외부 링크", link) : "") +
      traceFilesHtml(record) +
      '</article><div class="flow-card">' +
      "<h2>경험 돌아보기</h2><p>왼쪽 기록을 참고하여 세 질문에 모두 답해 주세요.</p>" +
      traceAiHtml(record) +
      QUESTIONS.map(function (item, index) {
        var exId = "trace-ex-" + item[0];
        var examples = TRACE_EXAMPLES[record.groupId ? "club" : "personal"] || QUESTION_EXAMPLES;
        return '<div class="q-block"><h2><label for="trace-q-' + item[0] + '"><span class="q-num">' + String(index + 1).padStart(2, "0") + "</span>" + item[1] + ' <span class="req">필수</span></label></h2>' +
          '<p class="q-example" id="' + exId + '">' + esc(examples[item[0]]) + "</p>" +
          '<textarea id="trace-q-' + item[0] + '" name="' + item[0] + '" maxlength="4000" aria-describedby="' + exId + '">' + esc(answerText(record, item[0])) + "</textarea>" +
          '<p class="pip-followup" id="trace-follow-' + item[0] + '" hidden></p></div>';
      }).join("") +
      "</div></div>" +
      '<p id="trace-progress" class="muted" aria-live="polite"></p><p id="trace-status" role="status"></p>' +
      '<div class="trace-actions"><button type="button" class="btn btn-line" id="trace-back">← 이전 단계</button>' +
      '<div class="trace-actions-right"><button type="button" class="btn btn-line" id="trace-save">임시저장</button>' +
      '<button type="button" class="btn btn-outline" id="trace-preview">미리보기</button>' +
      '<button type="button" class="btn btn-blue" id="trace-next">다음 단계로 <span aria-hidden="true">→</span></button></div></div></form></div>';
    syncTraceRequired(document.getElementById('trace-form'));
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

  // V5: AI 초안 채우기 — 지금은 화면만 있다(준비 중). 팀에서 실제 AI를 연결할 때는
  // window.PINFINITE_AI_DRAFT 에 아래 형태의 함수를 넣으면 버튼이 켜진다.
  //   입력: { recordId, title, category, year, group, content, formFields, attachments:[{name,type}] }
  //   출력(Promise): { action, difficulty, lesson, followups: { action?, difficulty?, lesson? } }
  // API 키는 브라우저 코드에 넣지 말고, 키를 보관한 서버(프록시)를 거쳐 호출해야 한다.
  function traceAiReady() { return typeof window.PINFINITE_AI_DRAFT === "function"; }
  function traceAiConsent(record) { return record.attachmentAiConsent === true || record.aiConsent === true; }
  function traceAiHtml(record) {
    var ready = traceAiReady();
    var consent = traceAiConsent(record);
    var note = !ready ? "AI 연결을 준비하고 있어요. 지금은 직접 작성해 주세요."
      : (consent ? "빈 칸만 채우고, 이미 쓴 답은 바꾸지 않아요. 채워진 내용은 꼭 직접 확인하고 고쳐 주세요."
        : "1단계에서 AI 처리에 동의한 기록만 사용할 수 있어요.");
    return '<div class="ai-draft" id="trace-ai">' +
      '<img src="assets/pip-carry.png" alt="" class="ai-draft-pip">' +
      '<div class="ai-draft-text"><p class="ai-draft-title">AI로 초안 채우기' + (ready ? "" : ' <span class="soon-tag">준비 중</span>') + "</p>" +
      "<p>왼쪽 기록과 첨부파일을 AI가 요약해 세 질문의 빈 칸을 채우고, 부족한 내용은 PIP이 한 번 더 물어봐요.</p>" +
      '<p class="muted" id="trace-ai-note">' + note + "</p></div>" +
      '<button type="button" class="btn btn-line" id="trace-ai-btn"' + (ready && consent ? "" : " disabled") + ">AI로 초안 채우기</button></div>";
  }
  function runTraceAi() {
    var form = document.getElementById("trace-form");
    var record = form ? findRecord(form.getAttribute("data-id")) : null;
    var note = document.getElementById("trace-ai-note");
    var btn = document.getElementById("trace-ai-btn");
    if (!record || !traceAiReady() || !traceAiConsent(record)) return;
    btn.disabled = true;
    note.textContent = "PIP이 기록을 읽고 있어요…";
    var payload = {
      recordId: record.recordId, title: record.title, category: categoryLabel(record), year: record.year,
      group: recordGroupLabel(record) || "개인 활동", content: record.originalContent || "", formFields: record.formFields || null,
      attachments: storedFiles(record).map(function (f) { return { name: f.name, type: f.type || "" }; })
    };
    Promise.resolve().then(function () { return window.PINFINITE_AI_DRAFT(payload); }).then(function (out) {
      out = out || {};
      var filled = 0;
      QUESTIONS.forEach(function (item) {
        var box = form.elements[item[0]];
        var text = String(out[item[0]] || "").trim();
        if (box && !box.value.trim() && text) { box.value = text; filled += 1; }
        var follow = document.getElementById("trace-follow-" + item[0]);
        var ask = out.followups && String(out.followups[item[0]] || "").trim();
        if (follow) { follow.hidden = !ask; follow.textContent = ask ? "PIP: " + ask : ""; }
      });
      syncTraceRequired(form);
      note.textContent = filled ? "빈 칸 " + filled + "개를 채웠어요. 내용을 확인하고 고쳐 주세요." : "채울 빈 칸이 없거나 AI가 답을 주지 않았어요.";
    }).catch(function () {
      note.textContent = "AI 요약을 불러오지 못했어요. 직접 작성해 주세요.";
    }).then(function () { btn.disabled = false; });
  }

  function infoRow(label, html) {
    return '<div class="info-row"><strong>' + label + "</strong><p>" + html + "</p></div>";
  }

  function renderPassport(params) {
    var root = document.getElementById("passport-root");
    var id = params.get("id") || "";
    var record = findRecord(id);
    var user = currentUser();
    if (!record || record.authorId !== user.authorId) {
      root.innerHTML = '<div class="flow"><header class="flow-head"><p class="badge">P-PASSPORT</p><h1 class="script flow-title" lang="en">Pass it forward.</h1><p>공개 설정을 볼 내 기록을 고르세요.</p></header>' +
        archiveRows(ownRecords(), "설정할 기록이 없습니다.") + "</div>";
      return;
    }
    if (passportNotice && passportNotice.id === record.recordId) {
      var doneCopy = {
        private: "소중한 경험 하나를 남겼어요!",
        club: "우리 동아리와 경험을 나눴어요!",
        department: "공개 검토 요청이 완료되었어요!"
      };
      root.innerHTML = '<div class="flow">' + stepperHtml(3, record.recordId) +
        '<div class="flow-card success-sheet"><img src="assets/pip-handoff.png" alt="자료를 전달하는 PIP"><div><h2>' +
        (doneCopy[passportNotice.kind] || doneCopy.private) + "</h2><p>" + esc(record.recordId) + " · " + esc(record.title) +
        '</p><div class="hero-actions"><a class="btn btn-blue" href="#/archive?tab=mine">내 기록으로 이동</a>' +
        '<a class="btn btn-line" href="#/library">라이브러리 둘러보기</a></div></div></div></div>';
      return;
    }
    var draft = record.passportDraft || null;
    var visibility = draft && draft.visibility ? draft.visibility : (record.visibility || "private");
    if (visibility === "club" && record.visibility !== "club") visibility = "private";
    if (["private", "club", "department"].indexOf(visibility) === -1) visibility = "private";
    var authorOn = draft ? draft.authorVerified === true : record.authorVerified === true;
    var shareOn = draft ? draft.shareConsent === true : record.shareConsent === true;
    var rightsOn = draft ? draft.rightsConfirmed === true : record.rightsConfirmed === true;
    var hasFiles = storedFiles(record).length > 0;
    var fileShareOn = draft ? draft.fileShareConsent === true : record.fileShareConsent === true;
    var clubAllowed = !!(record.groupId && isActiveMember(user.authorId, record.groupId));
    var clubNote = clubAllowed ? "" : (record.groupId ? " · 이 동아리 구성원만 선택할 수 있습니다" : " · 개인 활동 기록은 동아리에 공개할 수 없습니다");
    var finalLabel = visibility === "club" ? "동아리 공유하기" : (visibility === "department" ? "공개 검토 요청하기" : "기록 완료하기");
    var ready = traceComplete(record) && authorOn && (visibility === "private" || (shareOn && rightsOn)) && (visibility !== "club" || clubAllowed);
    root.innerHTML = '<div class="flow">' + stepperHtml(3, record.recordId) +
      '<div class="flow-head-row"><div><p class="badge">P-PASSPORT</p><h1 class="script flow-title" lang="en">Pass it forward.</h1><p>나의 경험을 확인하고 공유 방법을 선택해 보세요.</p></div>' +
      '<img class="flow-pip" src="assets/pip-handoff.png" alt="자료를 전달하는 PIP"></div>' +
      '<form id="passport-form" data-id="' + esc(record.recordId) + '" data-scope="' + esc(visibility) + '" novalidate>' +
      '<div class="trace-layout passport-layout"><article class="flow-card"><div class="card-tools"><p class="muted">' +
      esc(record.recordId) + " · " + esc(phaseLabel(record)) + '</p><a class="btn btn-line" href="#/trace?id=' +
      esc(record.recordId) + '">수정하기</a></div>' + previewBlocks(record, "passport") +
      '</article><aside class="flow-card"><h2>작성자 확인</h2><label class="check"><input type="checkbox" name="authorVerified"' +
      (authorOn ? " checked" : "") + '><span>경험카드 내용을 확인했습니다.</span></label><h2>공개 범위</h2><div class="choice-list">' +
      '<label><input type="radio" name="visibility" value="private"' + (visibility === "private" ? " checked" : "") + "><span>나만 보기</span></label>" +
      // V5: 공개 범위는 '나만 보기 / 행정학과 전체' 두 가지. 이미 동아리에 공유된 기록만 그 선택지를 남긴다.
      (record.visibility === "club" ? '<label><input type="radio" name="visibility" value="club"' + (visibility === "club" ? " checked" : "") + (clubAllowed ? "" : " disabled") +
      "><span>우리 동아리" + clubNote + "</span></label>" : "") +
      '<label><input type="radio" name="visibility" value="department"' + (visibility === "department" ? " checked" : "") + "><span>행정학과 전체</span></label></div>" +
      '<div id="passport-consents"' + (visibility === "private" ? " hidden" : "") + ">" +
      '<label class="check"><input type="checkbox" name="shareConsent"' + (shareOn ? " checked" : "") + "><span>선택한 범위에 자료를 공유하는 것에 동의합니다.</span></label>" +
      '<label class="check"><input type="checkbox" name="rightsConfirmed"' + (rightsOn ? " checked" : "") + "><span>개인정보 및 저작권 문제를 확인했습니다.</span></label>" +
      (hasFiles ? '<label class="check"><input type="checkbox" name="fileShareConsent"' + (fileShareOn ? " checked" : "") + '><span>첨부파일도 함께 공유합니다. <small class="muted">(선택) 동의하면 열람할 수 있는 학생이 로그인 후 내려받을 수 있어요.</small></span></label>' : "") +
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
    return !!record &&
      record.authorVerified === true &&
      record.shareConsent === true &&
      record.rightsConfirmed === true &&
      record.visibility === "department" &&
      record.status === "pending";
  }

  function reviewQueue() {
    return state.records.filter(canApprove).sort(byUpdated);
  }

  function returnedReviewRecords() {
    return state.records.filter(function (record) {
      return record.status === "returned" &&
        record.reviewAction !== "unpublish" &&
        record.visibility === "department" &&
        record.shareConsent === true &&
        record.authorVerified === true;
    }).sort(byUpdated);
  }

  function unpublishedRecords() {
    return state.records.filter(function (record) {
      return record.reviewAction === "unpublish";
    }).sort(byUpdated);
  }

  function clubSharedRecords() {
    return state.records.filter(function (record) {
      return record.visibility === "club" &&
        record.status === "approved" &&
        record.shareConsent === true &&
        record.authorVerified === true;
    }).sort(byUpdated);
  }

  function reviewBucket(tab) {
    if (tab === "approved") return publicRecords();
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
    if (record.status === "pending") return "검토 대기";
    return STATUS_LABEL[record.status] || record.status || "미기록";
  }

  function reviewStamp(record) {
    return [
      record.updatedAt, record.authorVerified, record.shareConsent, record.rightsConfirmed,
      record.visibility, record.status, record.reviewAction, record.title, record.situation,
      record.difficulty, record.action, record.lesson, record.source, record.groupName,
      record.year, record.category
    ].join("\u001f");
  }

  function readStoredRecord(id) {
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
    if (isLibraryVisible(record)) return true;
    if (record.reviewAction === "unpublish") return true;
    return record.status === "returned" &&
      record.reviewAction !== "unpublish" &&
      record.visibility === "department" &&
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
        esc(record.authorId) + "</td><td>" + esc(fieldText(record.category)) + "</td><td>" +
        esc(formatDate(when)) + "</td><td>" + esc(reviewStatusLabel(record)) + "</td><td>" +
        '<a class="btn btn-line" href="#/studio/review?id=' + esc(record.recordId) + '">검토하기</a></td></tr>';
    }).join("");
  }

  function reviewTableHtml(tab, query) {
    return '<div class="table-wrap"><table class="data-table" id="review-table" data-tab="' + esc(tab) + '"><thead><tr>' +
      "<th>자료 번호</th><th>활동명</th><th>작성자</th><th>활동 유형</th><th>공개 요청일</th><th>검토 상태</th><th></th>" +
      "</tr></thead><tbody id=\"review-rows\">" + reviewRowsMarkup(tab, query) + "</tbody></table></div>";
  }

  function dashboardHtml() {
    var stats = [
      ["학과 공개 경험카드", publicRecords().length],
      ["공개 검토 대기", reviewQueue().length],
      ["동아리 공유 경험카드", clubSharedRecords().length],
      ["수정 요청 자료", returnedReviewRecords().length]
    ];
    var cards = stats.map(function (item) {
      return '<article class="stat-card"><h2>' + item[0] + "</h2><p>" + item[1] + "</p></article>";
    }).join("");
    var recent = publicRecords().slice(0, 5);
    var recentHtml = recent.length
      ? '<ul class="studio-links">' + recent.map(function (record) {
        return '<li><a href="#/studio/review?id=' + esc(record.recordId) + '"><strong>' + esc(record.recordId) +
          "</strong> " + esc(record.title) + "</a><small>" + esc(record.authorId) + " · " +
          esc(formatDate(record.reviewedAt || record.updatedAt)) + "</small></li>";
      }).join("") + "</ul>"
      : '<p class="empty">최근 공개된 경험카드가 없습니다.</p>';
    return '<div class="studio-hello"><div><h1 class="script" lang="en">Good to see you.</h1>' +
      "<p>오늘의 지식관리 업무를 확인해 보세요.</p>" +
      '<p class="muted">교육용 가상 관리자 화면입니다. 실제 보안 접근통제가 아닙니다.</p></div>' +
      '<img src="assets/pip-handoff.png" alt="서류를 전달하는 PIP"></div>' +
      '<div class="stat-grid">' + cards + "</div>" +
      "<section><h2>검토 대기 자료</h2>" + reviewTableHtml("pending", "") + "</section>" +
      "<section><h2>최근 공개 자료</h2>" + recentHtml + "</section>";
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
      "<p>학과 전체 공개를 요청한 자료만 다룹니다. 개인 기록과 동아리 내부 공유는 이 목록에 넣지 않습니다.</p></header>" +
      '<nav class="studio-tabs" aria-label="검토 상태">' + tabs + "</nav>" +
      '<label class="studio-search">활동명 또는 활동 유형<input id="review-q" type="search" autocomplete="off"></label>' +
      reviewTableHtml(tab, "");
  }

  function reviewDetailHtml(id) {
    var record = findRecord(id);
    if (!record || !adminCanOpen(record)) {
      return '<a class="back-link" href="#/studio/review">← 검토 목록</a><article class="review-card"><h1>검토 대상이 아닙니다.</h1>' +
        "<p>개인 기록과 동아리 내부 공유는 학과 공개 검토 화면에 열지 않습니다. 원본 파일과 비공개 링크도 보여 주지 않습니다.</p></article>";
    }
    var facts = [
      ["자료 번호", record.recordId],
      ["활동명", record.title],
      ["계정", record.authorId], ["작성자 닉네임", authorLabel(record)],
      ["활동 단체", recordGroupLabel(record) || "개인 활동"],
      ["활동연도", record.year],
      ["활동 유형", categoryLabel(record)],
      ["어떤 활동", answerText(record, "action")],
      ["어려움", record.difficulty],
      ["배운 점", record.lesson],
      ["검색 태그", (record.tags || []).join(", ")],
      ["공개 가능한 자료 출처", record.source],
      ["작성일", formatDate(record.createdAt)],
      ["최종 수정일", formatDate(record.updatedAt)]
    ].map(function (item) {
      return '<div class="review-fact"><h2>' + item[0] + "</h2><p>" + esc(fieldText(item[1])) + "</p></div>";
    }).join("");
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
    if (canApprove(record) || isLibraryVisible(record)) {
      var checks = canApprove(record)
        ? '<fieldset><legend>검토 항목</legend>' +
          '<label class="check"><input type="checkbox" name="consent"><span>작성자의 공개 동의를 확인했습니다.</span></label>' +
          '<label class="check"><input type="checkbox" name="rights"><span>개인정보 및 저작권 관련 내용을 검토했습니다.</span></label>' +
          '<label class="check"><input type="checkbox" name="source"><span>공개되는 내용과 자료 출처를 확인했습니다.</span></label>' +
          '<label class="check"><input type="checkbox" name="fit"><span>학과 구성원이 활용하기에 적절한 내용인지 검토했습니다.</span></label></fieldset>'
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

  function logsHtml() {
    var items = state.logs.slice().sort(function (a, b) {
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    var body = items.length
      ? items.map(function (item) {
        var kind = item.targetType === "question" ? "질문" : item.targetType === "answer" ? "답변" : item.targetType === "knowledge" ? "지식자료" : item.targetType === "faq" ? "FAQ" : item.targetType === "member" ? "회원" : item.targetType === "club" ? "동아리" : "경험카드";
        var target = item.targetId || item.recordId || "";
        return "<tr><td>" + esc(item.logId) + "</td><td>" + esc(item.adminId) + "</td><td>" + esc(kind) + "</td><td>" + esc(target) +
          "</td><td>" + esc(item.action) + "</td><td>" + esc(item.beforeStatus) + "</td><td>" + esc(item.afterStatus) +
          "</td><td>" + esc(fieldText(item.reason)) + "</td><td>" + esc(formatDate(item.createdAt)) + "</td></tr>";
      }).join("")
      : '<tr><td colspan="9">저장된 운영기록이 없습니다.</td></tr>';
    return "<header class=\"studio-block\"><h1>운영기록</h1><p>경험카드 검토, Q&A 검토, 지식자료, FAQ, 회원과 동아리 처리 이력이 이 목록에 남습니다.</p></header>" +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>기록</th><th>관리자</th><th>유형</th><th>자료</th><th>처리</th><th>이전</th><th>이후</th><th>사유</th><th>일시</th></tr></thead><tbody>' +
      body + "</tbody></table></div>";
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
    if (!isAdmin()) return fail("가상 관리자만 처리할 수 있습니다.");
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
      if (!isLibraryVisible(stored)) return fail("학과에 공개된 자료만 공개를 중단할 수 있습니다.");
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
      record.visibility = "department";
      record.status = "approved";
      record.reviewAction = "approve";
      record.reviewReason = "";
    } else if (action === "return") {
      record.status = "returned";
      record.reviewAction = "return";
      record.reviewReason = comment;
    } else {
      record.status = "returned";
      record.reviewAction = "unpublish";
      record.reviewReason = comment;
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

  function renderStudio() {
    var admin = isAdmin();
    document.getElementById("studio-denied").hidden = admin;
    document.getElementById("studio-app").hidden = !admin;
    var main = document.getElementById("studio-main");
    if (!admin) {
      if (main) main.innerHTML = "";
      return;
    }
    var route = parseRoute();
    var section = route.section || "home";
    document.querySelectorAll("#studio-side a").forEach(function (link) {
      var group = ["members", "clubs"].indexOf(section) !== -1 ? "home" : ["qa", "faq"].indexOf(section) !== -1 ? "knowledge" : section;
      if (link.getAttribute("data-studio") === group) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    document.getElementById("studio-side").classList.remove("is-open");
    document.getElementById("studio-nav-toggle").setAttribute("aria-expanded", "false");
    document.getElementById("studio-alert").textContent = "알림 " + reviewQueue().length;
    var note = "";
    if (studioNotice) {
      note = '<p class="studio-notice" role="status">' + esc(studioNotice) + "</p>";
      studioNotice = null;
    }
    var body = laterHtml(section);
    if (section === "home") body = dashboardHtml();
    else if (section === "review") body = route.params.get("id") ? reviewDetailHtml(route.params.get("id")) : reviewListHtml(route.params);
    else if (section === "qa") body = route.params.get("id") ? qaAdminDetail(route.params.get("id")) : qaAdminList(route.params);
    else if (section === "knowledge") body = knowledgeStudioHtml(route);
    else if (section === "faq") body = faqStudioHtml(route);
    else if (section === "logs") body = logsHtml();
    else if (section === "members") body = membersAdminHtml(route.params);
    else if (section === "clubs") body = clubsAdminHtml(route.params);
    var subnav = "";
    var groups = [[ ["home", "#/studio", "운영 현황"], ["members", "#/studio/members", "회원관리"], ["clubs", "#/studio/clubs", "동아리 관리"] ], [ ["knowledge", "#/studio/knowledge", "지식자료"], ["qa", "#/studio/qa", "질문·답변"], ["faq", "#/studio/faq", "이용 안내"] ]];
    groups.forEach(function (items) {
      if (items.some(function (item) { return item[0] === section; })) subnav = '<nav class="studio-tabs studio-subnav" aria-label="세부 관리 메뉴">' + items.map(function (item) { return '<a href="' + item[1] + '"' + (item[0] === section ? ' aria-current="page"' : '') + '>' + item[2] + '</a>'; }).join("") + '</nav>';
    });
    main.innerHTML = subnav + note + body;
    syncQaConditional(document.getElementById("knowledge-form"));
    syncKnowledgeForm();
  }

  function showOnceForm() {
    document.getElementById("once-form").hidden = false;
    document.getElementById("once-success").hidden = true;
  }

  function showOnceSuccess(record, options) {
    options = options || {};
    document.getElementById("once-form").hidden = true;
    var box = document.getElementById("once-success");
    box.hidden = false;
    var heading = document.getElementById("once-success-title");
    heading.textContent = options.updated ? "기록을 갱신했습니다." : "소중한 경험 하나 확보!";
    var failed = (options.files || []).filter(function (file) { return !file.stored; });
    var detail = record.recordId + " · " + record.title + (options.updated ? " 기록을 같은 번호로 저장했어요." : " 기록을 비공개 초안으로 저장했어요.");
    if (options.reset) detail += " 내용이 바뀌어 비공개 초안으로 되돌렸습니다.";
    if (failed.length) detail += " 보관하지 못한 파일: " + failed.map(function (file) { return file.name; }).join(", ") + ".";
    else detail += " 지금은 나만 볼 수 있어요. 다른 사람에게 보여줄지는 마지막 단계에서 정하고, AI 요약을 쓸지는 그와 상관없이 따로 정해요.";
    document.getElementById("once-success-detail").textContent = detail;
    document.getElementById("once-to-trace").setAttribute("href", "#/trace?id=" + record.recordId);
    heading.focus();
  }

  function renderOnceFiles(record) {
    var list = document.getElementById("once-file-list");
    var form = document.getElementById("once-form");
    var kept = record && Array.isArray(record.attachments) ? record.attachments.filter(function (item) {
      return onceRemoved.indexOf(item.fileId) === -1;
    }) : [];
    var pending = form && form.elements.files ? Array.prototype.slice.call(form.elements.files.files || []) : [];
    var html = kept.map(function (item) {
      var status = item.stored ? "이 브라우저에 보관됨" : ("보관되지 않음" + (item.note ? " · " + item.note : ""));
      return "<li><span>" + esc(item.name) + '</span> <span class="muted">' + esc(status) + "</span>" +
        (item.stored ? ' <button type="button" class="text-btn" data-open-file="' + esc(item.fileId) + '">열기</button>' : "") +
        ' <button type="button" class="text-btn" data-drop-file="' + esc(item.fileId) + '">빼기</button></li>';
    }).join("");
    html += pending.map(function (file) {
      return "<li>" + esc(file.name) + ' <span class="muted">저장 전 · 분석하지 않음</span></li>';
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
  // V5: P∞INFINITE 양식 항목. 준비·마무리·결과 내용만 선택, 나머지는 필수.
  var TEMPLATE_KEYS = [
    ["purpose", "계기·목적", true], ["prepare", "준비", false], ["progress", "진행", true],
    ["wrapup", "마무리", false], ["result", "결과 내용", false],
    ["trouble", "어려웠던 점", true], ["recommend", "이렇게 하세요", true], ["avoid", "이건 피하세요", true]
  ];
  // 이전 버전 양식에만 있던 항목(활동 일시·참여 인원·자료 저장 위치)은 저장된 값이 있으면 화면에 보여 준다.
  var TEMPLATE_DISPLAY_KEYS = [["date", "활동 일시"], ["people", "참여 인원"]].concat(
    TEMPLATE_KEYS.map(function (item) { return [item[0], item[1]]; }),
    [["location", "자료 저장 위치"]]
  );
  // V5: 기록 유형(개인/동아리)에 따라 예시 문장을 다르게 보여 준다.
  var ONCE_EXAMPLES = {
    personal: {
      title: "ex. 2025 장흥군 정책 제안 공모전",
      content: "ex.\n[활동 계기·목표] 평소 인구소멸에 관심이 많았는데, 장흥군이 노벨 문학도시로 선정되었다는 소식에 흥미를 느꼈어요.\n[진행 과정] 마음 맞는 친구들과 팀을 꾸려 장흥군의 기본 정보와 현황을 조사했어요. 조사하다 보니 지역의 문제와 장점이 서로 보완 관계가 될 수 있다는 걸 발견했어요.\n[결과] 노후주택이 많다는 특징과 문화 창작의 중심지라는 점을 연결해, 지속 가능한 문학 창작 플랫폼을 제안했어요."
    },
    club: {
      title: "ex. 2025 너울 정책 제안 프로젝트",
      content: "ex.\n[활동 계기·목표] 동아리에서 지역 정책을 주제로 팀 프로젝트를 하기로 하고, 관심사가 비슷한 부원끼리 팀을 꾸렸어요.\n[진행 과정] 팀원들끼리 매주 회의를 열어 주제를 상의한 결과, 장흥군의 인구소멸 문제를 다루기로 했어요. 역할을 나눠 지역 현황과 문화 자원을 조사했어요.\n[결과] 노후주택과 문학 자원을 연결한 ‘문학 창작 플랫폼’을 정책으로 제안하고, 동아리 발표회에서 공유했어요."
    }
  };
  var TRACE_EXAMPLES = {
    personal: QUESTION_EXAMPLES,
    club: {
      action: "ex. 동아리 팀원들과 매주 회의를 열어 장흥군 현황을 나눠 조사하고, 상의한 결과를 모아 ‘문학 창작 플랫폼’ 정책을 제안했어요.",
      difficulty: "ex. 팀원마다 생각한 방향이 달라 주제를 하나로 정하기 어려웠고, 회의 시간을 맞추는 것도 쉽지 않았어요.",
      lesson: "ex. 처음에 역할과 회의 규칙을 정해 두면 팀 프로젝트가 훨씬 수월해진다는 걸 배웠어요."
    }
  };

  function onceMode(route) {
    var mode = route.params.get("mode");
    return mode === "direct" || mode === "template" ? mode : "material";
  }
  function onceScope(route, record) {
    if (record) return record.groupId ? "club" : "personal";
    return route.params.get("scope") === "club" ? "club" : "personal";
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
  function syncOnceChoices(form) {
    document.getElementById("once-other-category-wrap").hidden = form.elements.category.value !== "기타";
    var group = onceGroup(form,findRecord(parseRoute().params.get("id") || ""));
    form.elements.groupName.value = group ? (group.groupName || "개인 활동") : "";
  }
  function syncOnceAI(record) {
    var form = document.getElementById("once-form");
    var kept = (record && record.attachments || []).some(function(f) {return f.stored && onceRemoved.indexOf(f.fileId) === -1;});
    var pending = Array.from(form.elements.files.files || []).some(function(f){return f.size <= FILE_LIMIT;});
    document.getElementById("once-ai-wrap").hidden = !(kept || pending);
    if (!(kept || pending)) form.elements.aiConsent.checked = false;
  }
  function renderOnce() {
    updateUserUi();
    var route = parseRoute();
    var id = route.params.get("id") || "";
    var mode = onceMode(route);
    var record = id ? findRecord(id) : null;
    var owner = !!(record && record.authorId === currentUser().authorId);
    document.getElementById("once-stepper").innerHTML = stepperHtml(1, owner ? id : "");
    if (onceSavedId && findRecord(onceSavedId)) {
      showOnceSuccess(findRecord(onceSavedId));
      return;
    }
    var alertBox = document.getElementById("once-alert");
    var form = document.getElementById("once-form");
    if (id && !owner) {
      form.hidden = true;
      document.getElementById("once-success").hidden = true;
      alertBox.hidden = false;
      alertBox.textContent = "이 활동 기록은 현재 가상 사용자가 수정할 수 없습니다.";
      return;
    }
    showOnceForm();
    alertBox.hidden = true;
    alertBox.textContent = "";
    var submit = document.getElementById("once-submit");
    var hint = document.getElementById("once-hint");
    var lead = document.getElementById("once-lead");
    var key = id + "|" + mode + "|" + currentUser().authorId + "|" + (route.params.get("scope") || "") + "|" + (route.params.get("club") || "");
    if (key === onceRouteKey) return;
    onceRouteKey = key;
    onceRemoved = [];
    form.reset();
    var scope = onceScope(route, owner ? record : null);
    var templateBox = document.getElementById("activity-template");
    templateBox.hidden = mode !== "template";
    document.getElementById("once-content-wrap").hidden = mode === "template";
    fillTemplateFields(owner ? record.formFields : null);
    // V5: '추가 정보 입력' 접기 영역은 쓰지 않는다. 방식마다 필요한 칸만 닉네임 칸 뒤로 꺼내 놓는다.
    //  - 직접 작성하기: 관련 외부 링크(선택), 검색 태그(선택)
    //  - 기존 활동자료 활용하기: 관련 파일(필수), 자료 유형(선택), 자료 출처(필수), 검색 태그(선택)
    //  - 양식 활용하기: P∞INFINITE 양식 칸만
    var extra = document.getElementById("once-extra");
    var extraGrid = extra.querySelector(".form-grid");
    var anchor = document.getElementById("once-direct-anchor");
    var fileHomeBox = document.getElementById("once-file-home");
    var fileSlot = document.getElementById("once-file-slot");
    ["once-doctype-field", "once-source-field", "once-link-field", "once-tags-field"].forEach(function (fid) {
      var el = document.getElementById(fid);
      extraGrid.insertBefore(el, fileHomeBox);
      el.classList.add("span-2");
    });
    fileHomeBox.appendChild(document.getElementById("once-file-field"));
    var place = mode === "direct" ? [["once-link-field", false], ["once-tags-field", true]]
      : mode === "material" ? [["once-file-slot", true], ["once-doctype-field", false], ["once-source-field", false], ["once-tags-field", true]]
      : [];
    if (mode === "material") fileSlot.appendChild(document.getElementById("once-file-field"));
    place.forEach(function (item) {
      var el = document.getElementById(item[0]);
      anchor.parentNode.insertBefore(el, anchor);
      el.classList.toggle("span-2", item[1]);
    });
    if (mode !== "material") anchor.parentNode.insertBefore(fileSlot, anchor.nextSibling);
    extra.open = false;
    extra.hidden = true;
    // V5: 직접 작성하기·양식 활용하기는 작성한 내용에 대한 AI 활용 동의를 따로 받는다(첨부파일 동의는 자료 활용하기에 있음).
    var textAi = document.getElementById("once-text-ai-wrap");
    textAi.hidden = mode === "material";
    extra.parentNode.insertBefore(textAi, extra); // 맨 아래(저장 버튼 바로 위)에 둔다.
    form.elements.contentAiConsent.checked = !!(owner && record.aiConsent === true);
    var examples = ONCE_EXAMPLES[scope] || ONCE_EXAMPLES.personal;
    form.elements.title.placeholder = examples.title;
    form.elements.originalContent.placeholder = examples.content;
    var contentReq = document.querySelector("#once-content-wrap .req, #once-content-wrap .opt");
    if (contentReq) {
      contentReq.className = mode === "material" ? "opt" : "req";
      contentReq.textContent = mode === "material" ? "선택" : "필수";
    }
    form.elements.year.placeholder = "ex. " + new Date().getFullYear();
    form.elements.materialAuthor.value = owner ? materialAuthorLabel(record) : (currentUser().displayName || currentUser().authorId);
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
      groups.push({ id: "personal", name: "개인 활동" });
    }
    form.elements.groupChoice.innerHTML = groups.map(function (g) {
      return '<option value="' + esc(g.id) + '"' + (g.disabled ? " disabled" : "") + ">" + esc(g.name) + (g.disabled ? " (가입 승인 필요)" : "") + "</option>";
    }).join("");
    document.getElementById("once-group-wrap").hidden = scope !== "club";
    if (scope === "club") {
      var wanted = owner ? record.groupId : (route.params.get("club") || "");
      var firstOpen = groups.filter(function (g) { return !g.disabled; })[0];
      form.elements.groupChoice.value = groups.some(function (g) { return g.id === wanted && !g.disabled; }) ? wanted : (firstOpen ? firstOpen.id : "");
    } else {
      form.elements.groupChoice.value = "personal";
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
      form.elements.originalContent.value = record.originalContent || "";
      form.elements.source.value = record.source || "";
      form.elements.externalLink.value = record.externalLink || "";
      form.elements.tags.value = (record.tags || []).join(", ");
      form.elements.aiConsent.checked = record.attachmentAiConsent === true && (record.attachments || []).filter(function(f){return f.stored;}).every(function(f){return (record.attachmentAiFileIds || []).indexOf(f.fileId)!==-1;});
      lead.textContent = "저장된 활동 정보를 고칩니다. 저장해도 같은 기록 번호가 유지됩니다.";
      submit.textContent = "수정하고 경험 정리로";
      hint.textContent = "";
    } else if (mode === "template") {
      form.elements.documentType.value = "P∞INFINITE 양식";
      lead.textContent = "P∞INFINITE 양식에 맞춰 적으면, 이어서 경험 정리로 갑니다. 새 기록은 비공개 초안입니다.";
      hint.textContent = "";
    } else if (mode === "direct") {
      form.elements.documentType.value = "직접 작성";
      lead.textContent = "활동 정보를 먼저 남긴 뒤, 세 가지 질문으로 경험을 정리합니다. 새 기록은 비공개 초안입니다.";
      hint.textContent = "";
    } else {
      lead.textContent = "보고서나 자료를 첨부하세요. 현재 파일 내용은 분석하지 않습니다.";
      hint.textContent = "";
    }
    hint.hidden = !hint.textContent;
    if (!owner) submit.textContent = "비공개 초안으로 저장";
    syncOnceChoices(form);
    renderOnceFiles(owner ? record : null);
  }

  function saveOnce(form) {
    var alertBox = document.getElementById("once-alert");
    var submit = document.getElementById("once-submit");
    if (!canRecord()) return;
    clearInvalid(form);
    var mode = onceMode(parseRoute());
    var title = form.elements.title.value.trim();
    var formFields = mode === "template" ? readTemplateFields() : null;
    var content = mode === "template" ? templateText(formFields) : form.elements.originalContent.value.trim();
    var year = form.elements.year.value.trim();
    var link = form.elements.externalLink.value.trim();
    var messages = [];
    var materialAuthor = form.elements.materialAuthor.value.trim();
    var existingForAuthors = findRecord(parseRoute().params.get("id") || "");
    var coAuthors = existingForAuthors && Array.isArray(existingForAuthors.coAuthors) ? existingForAuthors.coAuthors.slice() : [];
    var selectedGroup = onceGroup(form, existingForAuthors);
    if (!title) {
      messages.push("활동명을 입력해 주세요.");
      form.elements.title.classList.add("is-invalid");
    }
    if (mode === "template") {
      TEMPLATE_KEYS.forEach(function (item) {
        if (item[2] && !formFields[item[0]]) {
          messages.push(item[1] + "을(를) 입력해 주세요.");
          var el = document.querySelector('#activity-template [data-form-key="' + item[0] + '"]');
          if (el) el.classList.add("is-invalid");
        }
      });
    } else if (!content && mode !== "material") {
      messages.push("활동 내용을 입력해 주세요.");
      form.elements.originalContent.classList.add("is-invalid");
    }
    if (mode === "material") {
      // V5: 기존 활동자료 활용하기는 관련 파일과 자료 출처가 필수, 활동 내용은 선택.
      var existingFiles = existingForAuthors && Array.isArray(existingForAuthors.attachments) ? existingForAuthors.attachments.filter(function (item) {
        return onceRemoved.indexOf(item.fileId) === -1;
      }) : [];
      var pickedFiles = form.elements.files && form.elements.files.files ? form.elements.files.files.length : 0;
      if (!existingFiles.length && !pickedFiles) {
        messages.push("관련 파일을 첨부해 주세요.");
        form.elements.files.classList.add("is-invalid");
      }
      if (!form.elements.source.value.trim()) {
        messages.push("자료 출처를 입력해 주세요.");
        form.elements.source.classList.add("is-invalid");
      }
    }
    if (content.length > 4000) messages.push("활동 내용은 4000자 이내로 작성해 주세요.");
    if (!selectedGroup || (form.elements.groupChoice.value !== "personal" && !selectedGroup.groupId)) {
      messages.push("활동 단체를 선택해 주세요.");
      form.elements.groupChoice.classList.add("is-invalid");
    }
    if (!form.elements.category.value) {
      messages.push("활동 유형을 선택해 주세요.");
      form.elements.category.classList.add("is-invalid");
    }
    if (form.elements.category.value === "기타" && !form.elements.otherCategory.value.trim()) {
      messages.push("기타 활동 유형을 입력해 주세요.");
      form.elements.otherCategory.classList.add("is-invalid");
    }
    if (!materialAuthor) {
      messages.push("작성자 닉네임을 입력해 주세요.");
      form.elements.materialAuthor.classList.add("is-invalid");
    }
    if (!year) {
      messages.push("활동연도를 입력해 주세요.");
      form.elements.year.classList.add("is-invalid");
    } else if (!/^[1-9]\d{3}$/.test(year)) {
      messages.push("활동연도를 네 자리 숫자로 입력해 주세요.");
      form.elements.year.classList.add("is-invalid");
    }
    if (link && !/^https?:\/\//i.test(link)) {
      messages.push("관련 외부 링크는 http 또는 https로 시작해 주세요.");
      form.elements.externalLink.classList.add("is-invalid");
    }
    var routeNow = parseRoute();
    var existingNow = findRecord(routeNow.params.get("id") || "");
    if (!existingNow && routeNow.params.get("scope") === "club" && (!selectedGroup || !selectedGroup.groupId)) {
      messages.push("가입이 승인된 동아리만 동아리 활동 기록으로 저장할 수 있습니다.");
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
        : "이 브라우저에는 기록이 저장되지 않았습니다.";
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
    var recordId = existing ? existing.recordId : nextRecordId();
    var files = Array.prototype.slice.call(form.elements.files.files || []);
    Promise.all(files.map(function (file) { return storeAttachment(recordId, file); })).then(function (added) {
      var group = selectedGroup;
      var tags = form.elements.tags.value.split(",").map(function (tag) { return tag.trim(); }).filter(Boolean);
      var now = new Date().toISOString();
      var kept = existing && Array.isArray(existing.attachments) ? existing.attachments.filter(function (item) {
        return onceRemoved.indexOf(item.fileId) === -1;
      }) : [];
      var attachmentAiConsent = form.elements.aiConsent.checked && kept.concat(added).some(function(f){return f.stored;});
      var attachmentAiFileIds = attachmentAiConsent ? kept.concat(added).filter(function(f){return f.stored;}).map(function(f){return f.fileId;}) : [];
      var prior = existing ? cloneRecord(existing) : null;
      function cleanupNewFiles(){added.filter(function(f){return f.stored;}).forEach(function(f){deleteStoredFile(recordId,f.fileId);});}
      function cleanupRemovedFiles(){onceRemoved.forEach(function(fileId){deleteStoredFile(recordId,fileId);});}
      if (existing) {
        var next = {
          title: title,
          materialAuthor: materialAuthor, coAuthors: coAuthors, otherCategory: form.elements.category.value === "기타" ? form.elements.otherCategory.value.trim() : "",
          year: year,
          category: form.elements.category.value,
          documentType: form.elements.documentType.value,
          originalContent: content,
          source: form.elements.source.value.trim(),
          externalLink: link,
          groupName: group.groupName,
          groupId: group.groupId,
          tags: tags,
          attachments: kept.concat(added)
        };
        if (mode === "template") next.formFields = formFields;
        var changed = ["title", "year", "category", "documentType", "originalContent", "source", "externalLink", "groupName", "groupId", "materialAuthor", "otherCategory"].some(function (key) {
          return String(key === "materialAuthor" ? materialAuthorLabel(existing) : existing[key] || "") !== String(next[key] || "");
        }) || JSON.stringify(existing.tags || []) !== JSON.stringify(tags) || JSON.stringify((existing.attachments || []).map(function (item) { return item.fileId; })) !== JSON.stringify(next.attachments.map(function (item) { return item.fileId; }));
        changed = changed || (mode === "template" && JSON.stringify(existing.formFields || {}) !== JSON.stringify(formFields));
        var wasPublic = publicationActive(existing);
        Object.keys(next).forEach(function (key) { existing[key] = next[key]; });
        existing.attachmentAiConsent = !!attachmentAiConsent; existing.attachmentAiFileIds = attachmentAiFileIds;
        if (mode !== "material") existing.aiConsent = form.elements.contentAiConsent.checked === true;
        existing.updatedAt = now;
        var reset = false;
        if (changed && wasPublic) {
          applyReset(existing);
          reset = true;
        }
        if (!persistRecords()) {
          restoreRecord(existing, prior); cleanupNewFiles();
          alertBox.hidden = false;
          alertBox.textContent = "이 브라우저에는 기록이 저장되지 않았습니다.";
          submit.disabled = false;
          return;
        }
        cleanupRemovedFiles();
        onceRemoved = [];
        onceSavedId = existing.recordId;
        showOnceSuccess(existing, { updated: true, reset: reset, files: added });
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
          documentType: form.elements.documentType.value,
          originalContent: content,
          source: form.elements.source.value.trim(),
          externalLink: link,
          tags: tags,
          attachments: added,
          entryMode: mode,
          formFields: formFields || undefined,
          aiConsent: mode !== "material" && form.elements.contentAiConsent.checked === true, attachmentAiConsent: !!attachmentAiConsent, attachmentAiFileIds: attachmentAiFileIds,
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
          alertBox.textContent = "이 브라우저에는 기록이 저장되지 않았습니다. 새로고침하면 입력 내용이 사라집니다.";
          submit.disabled = false;
          return;
        }
        onceSavedId = created.recordId;
        showOnceSuccess(created, { updated: false, reset: false, files: added });
      }
      alertBox.hidden = true;
      form.reset();
      submit.disabled = false;
    }).catch(function () {
      submit.disabled = false;
      alertBox.hidden = false;
      alertBox.textContent = "파일을 확인하는 중 문제가 생겨 저장하지 않았습니다.";
    });
  }

  function traceFields(form) {
    var fields = {};
    QUESTIONS.forEach(function (item) {
      fields[item[0]] = form.elements[item[0]].value.trim();
    });
    return fields;
  }

  function traceDirty() {
    var form = document.getElementById("trace-form");
    if (!form) return false;
    var record = findRecord(form.getAttribute("data-id"));
    if (!record) return false;
    var fields = traceFields(form);
    return QUESTIONS.some(function (item) {
      return answerText(record, item[0]) !== fields[item[0]];
    });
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
    var changed = QUESTIONS.some(function (item) {
      return answerText(record, item[0]) !== fields[item[0]];
    });
    if (!changed) {
      if (state.recordsMode !== "ok") {
        status.textContent = "이 브라우저에는 기록이 저장되지 않았습니다.";
        return false;
      }
      status.textContent = "임시저장했습니다.";
      return true;
    }
    if (state.recordsMode !== "ok") {
      status.textContent = state.recordsMode === "corrupt"
        ? "기존 저장 기록을 읽지 못해 덮어쓰지 않았습니다."
        : "이 브라우저에는 기록이 저장되지 않았습니다.";
      return false;
    }
    var snap = cloneRecord(record);
    var wasPublic = publicationActive(record);
    QUESTIONS.forEach(function (item) { record[item[0]] = fields[item[0]]; });
    record.updatedAt = new Date().toISOString();
    var reset = false;
    if (wasPublic) {
      applyReset(record);
      reset = true;
    }
    if (!persistRecords()) {
      restoreRecord(record, snap);
      status.textContent = "이 브라우저에는 기록이 저장되지 않았습니다.";
      return false;
    }
    status.textContent = reset
      ? "임시저장했습니다. 내용이 바뀌어 비공개 초안으로 되돌렸습니다."
      : "임시저장했습니다.";
    return true;
  }

  var openCardId = "";
  function cardModalHtml(record) {
    var tags = Array.isArray(record.tags) ? record.tags.filter(Boolean) : [];
    return '<div class="modal-card-head"><p class="exp-meta">' + esc(record.recordId) + " · " + esc(recordGroupLabel(record) || "개인 활동") + " · " +
      esc(record.year || "연도 미기록") + " · " + esc(authorLabel(record)) + "</p>" + cardActionsHtml(record, true) + "</div>" +
      '<p class="meta-row"><span class="chip blue">' + esc(categoryLabel(record)) + "</span></p>" +
      QUESTIONS.map(function (item) {
        return '<section class="detail-section qa-block"><h3 class="qa-label">' + item[2] + "</h3><p>" + esc(fieldText(answerText(record, item[0]))) + "</p></section>";
      }).join("") +
      (tags.length ? '<p class="tag-line">' + esc(tagLine(tags)) + "</p>" : "");
  }
  function openCardModal(id) {
    var record = findRecord(id);
    if (!record || !canView(record, currentUser())) return;
    openCardId = id;
    document.getElementById("card-modal-title").textContent = record.title;
    document.getElementById("card-modal-body").innerHTML = cardModalHtml(record);
    document.getElementById("card-modal").hidden = false;
    document.getElementById("card-modal-close").focus();
  }

  function openPreview() {
    openCardId = "";
    document.getElementById("card-modal-title").textContent = "경험카드 미리보기";
    var form = document.getElementById("trace-form");
    if (!form) return;
    var record = findRecord(form.getAttribute("data-id"));
    if (!record) return;
    document.getElementById("card-modal-body").innerHTML = previewFromFields(record, traceFields(form));
    document.getElementById("card-modal").hidden = false;
    document.getElementById("card-modal-close").focus();
  }

  function closePreview() {
    var modal = document.getElementById("card-modal");
    if (modal) modal.hidden = true;
    openCardId = "";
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

  function passportChoice(form) {
    var selected = form.querySelector('input[name="visibility"]:checked');
    return selected ? selected.value : "private";
  }

  function syncPassport(form) {
    var visibility = passportChoice(form);
    var consents = document.getElementById("passport-consents");
    if (consents) consents.hidden = visibility === "private";
    var button = document.getElementById("passport-final");
    if (!button) return;
    button.textContent = visibility === "club" ? "동아리 공유하기" : (visibility === "department" ? "공개 검토 요청하기" : "기록 완료하기");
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
        : "이 브라우저에는 기록이 저장되지 않았습니다.";
      return false;
    }
    var visibility = passportChoice(form);
    var verified = form.elements.authorVerified.checked === true;
    var share = form.elements.shareConsent.checked === true;
    var rights = form.elements.rightsConfirmed.checked === true;
    var fileShare = !!(form.elements.fileShareConsent && form.elements.fileShareConsent.checked) && storedFiles(record).length > 0;
    var clubInput = form.querySelector('input[value="club"]');
    if (finalSave) {
      if (!traceComplete(record)) {status.textContent="P-TRACE 필수항목을 먼저 작성해 주세요.";return false;}
      if (!verified) {
        status.textContent = "경험카드 내용을 확인해 주세요.";
        return false;
      }
      if (visibility === "club" && (!isActiveMember(currentUser().authorId, record.groupId) || (clubInput && clubInput.disabled))) {
        status.textContent = "가입이 승인된 이 동아리의 구성원만 동아리에 공유할 수 있습니다.";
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
        fileShareConsent: visibility === "private" ? false : fileShare
      };
    } else {
      record.passportDraft = null;
      record.authorVerified = true;
      record.fileShareConsent = visibility !== "private" && fileShare;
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
        record.status = "approved";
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
      status.textContent = "이 브라우저에는 기록이 저장되지 않았습니다.";
      return false;
    }
    if (!finalSave) {
      status.textContent = "임시저장했습니다. 공개 범위는 아직 반영하지 않았습니다.";
      return true;
    }
    passportNotice = { id: record.recordId, kind: visibility };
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

  var QA_CATEGORIES = ["학과 생활", "학과 행정", "동아리 운영", "공모전", "진로 및 취업", "수업 및 학습", "기타"];
  var qaUi = { notice: "", editAnswer: "", editComment: "", busy: false };
  var askUi = { activeId: "", sideOpen: false, notice: "", draft: "", unsaved: null, justSent: false };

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
      if (nextStatus === "draft") archiveNotice = "임시저장했습니다. 질문 목록에는 나오지 않습니다.";
      else qaUi.notice = "질문을 등록했습니다.";
      location.hash = nextStatus === "draft" ? "#/archive?tab=questions" : "#/qa/q/" + questionId;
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
    location.hash = "#/archive?tab=questions";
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
    if (!isAdmin()) return fail("가상 관리자만 처리할 수 있습니다.");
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
  var FAQ_CATEGORIES = ["서비스 이용", "기록 및 경험카드", "공개 및 개인정보", "라이브러리", "MY ARCHIVE", "Q&A", "기타"];

  function seedFaqs() {
    var rows = [
      ["서비스 이용", "P∞INFINITE는 어떤 서비스인가요?", "행정학과 학생의 활동 기록을 경험카드로 남기고, 공개가 승인된 카드를 라이브러리에서 보며, 질문과 답변을 나누는 교육용 프로토타입입니다. 자료는 이 브라우저에만 저장됩니다.", "서비스,기록"],
      ["기록 및 경험카드", "경험카드는 어떻게 작성하나요?", "RECORD에서 P-ONCE로 활동명과 내용을 저장합니다. 이어서 P-TRACE에서 상황, 어려움, 행동, 교훈을 적고 P-PASSPORT에서 공개 범위를 정합니다.", "작성,P-ONCE"],
      ["기록 및 경험카드", "P-ONCE와 P-TRACE는 무엇인가요?", "P-ONCE는 활동 자료를 등록하는 단계입니다. P-TRACE는 그 경험을 네 가지 질문으로 정리하는 단계입니다.", "P-ONCE,P-TRACE"],
      ["공개 및 개인정보", "P-PASSPORT에서는 무엇을 하나요?", "작성자 확인과 공개 범위를 정합니다. 나만 보기, 우리 동아리, 행정학과 전체를 고를 수 있습니다. 학과 전체는 가상 관리자의 승인 뒤에 라이브러리에 나타납니다.", "공개"],
      ["공개 및 개인정보", "기록을 다른 학생에게 공개하지 않아도 되나요?", "네. 새 기록은 비공개 초안이고, 나만 보기로 둘 수 있습니다.", "비공개"],
      ["공개 및 개인정보", "학과 공개를 요청하면 바로 공개되나요?", "아니요. 작성자 확인과 공개 동의, 개인정보·저작권 확인이 된 요청만 검토 대기가 됩니다. 가상 관리자가 승인한 카드만 라이브러리에 나타납니다.", "검토"],
      ["공개 및 개인정보", "공개한 경험카드를 다시 비공개로 변경할 수 있나요?", "네. MY ARCHIVE에서 공개 철회를 누르면 바로 비공개가 됩니다.", "철회"],
      ["공개 및 개인정보", "첨부파일도 자동으로 공개되나요?", "아니요. 경험카드의 원본 파일은 자동으로 공개되지 않습니다. Q&A 첨부파일도 작성자가 따로 공개에 동의해야 다른 사람에게 보입니다.", "파일"],
      ["라이브러리", "다른 학생의 경험카드를 저장할 수 있나요?", "열람할 수 있는 카드는 MY ARCHIVE의 저장한 카드에 담을 수 있습니다. 나중에 볼 수 없게 된 카드는 제목 없이 안내만 남습니다.", "북마크"],
      ["MY ARCHIVE", "작성 중인 기록은 어디에서 확인하나요?", "MY ARCHIVE의 내 기록에서 작성 중 상태를 확인하고 이어 작성할 수 있습니다.", "작성 중"],
      ["Q&A", "Q&A 답변 채택과 관리자 검토는 어떻게 다른가요?", "채택은 질문 작성자가 도움이 된 답변을 고른 것입니다. 관리자 검토는 지식자료 후보인지 확인한 것입니다. 채택만으로 검증된 지식이나 공식 안내가 되지 않습니다.", "채택,검토"],
      ["Q&A", "지식자료 활용 동의는 필수인가요?", "아니요. 동의하지 않아도 질문과 답변을 등록할 수 있습니다. 관리자가 그 내용을 지식자료로 쓰려면 작성자의 별도 동의가 필요합니다.", "동의"]
    ];
    return rows.map(function (row, index) {
      return {
        faqId: "FAQ" + String(index + 1).padStart(2, "0"),
        category: row[0],
        question: row[1],
        answer: row[2],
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
        if (!record || record.held === true) return false;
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

  function searchAsk(question, user) {
    var sources = askSources(user);
    var query=askCompact(question);
    if(canUseService(user) && (/활동기록지/.test(query) || (/인수인계|동아리활동기록/.test(query) && /양식|파일|다운로드|보내|받아/.test(query)))) return {keywords:["양식"],items:[{type:"template",id:"LF01",score:100,item:ACTIVITY_TEMPLATE,keywords:["양식"]}]};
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
        { text: item.situation, weight: 2 },
        { text: item.difficulty, weight: 2 },
        { text: item.action, weight: 2 },
        { text: item.lesson, weight: 2 }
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
    if(type==="template")return libraryQuery(new URLSearchParams(),{q:ACTIVITY_TEMPLATE.title});
    if (type === "faq") return "#/faq?id=" + encodeURIComponent(id);
    if (type === "card") return "#/card/" + encodeURIComponent(id);
    if (type === "knowledge") return "#/knowledge/" + encodeURIComponent(id);
    return "#/ask";
  }

  function askTypeLabel(type) {
    if(type==="template")return "공통 양식";
    if (type === "faq") return "FAQ";
    if (type === "card") return "LIBRARY";
    return "지식자료";
  }

  function askSourceBlock(entry) {
    var item = entry.item;
    var link = "<a class=\"btn btn-line\" href=\"" + askHref(entry.type, entry.id) + "\">원본 자료 보기</a>";
    if(entry.type==="template")return '<section class="ask-source"><p class="kicker">LIBRARY · 공통 양식</p><h3>동아리 활동 기록지</h3><p>인수인계에 활용할 수 있는 활동 기록 양식입니다. 별도의 관리자 인수인계서는 아닙니다.</p><ul class="plain-list"><li>활동 개요 및 배경</li><li>진행 과정 및 결과</li><li>시행착오 및 다음 기수에게</li><li>작성자 확인 및 공개 구분</li></ul><div class="template-actions">'+templateDownloadHtml()+link+(canRecord()?'<a class="btn btn-line" href="#/once?mode=direct&scope=personal&category=handover&template=LF01">웹에서 작성</a>':'')+'</div><p class="field-hint">등록된 양식을 안내하는 키워드 검색 결과이며 외부 AI를 사용하지 않았습니다.</p></section>';
    if (entry.type === "faq") {
      return "<section class=\"ask-source\"><p class=\"kicker\">FAQ</p><h3>" + esc(item.question) + "</h3><p class=\"ask-copy\">" + esc(item.answer) + "</p>" + link + "</section>";
    }
    if (entry.type === "knowledge") {
      var sourceBits = [item.sourceTitle, item.sourceOrganization].filter(Boolean);
      var url = validLink(item.sourceUrl) ? "<p><a href=\"" + esc(item.sourceUrl) + "\" rel=\"noopener noreferrer\">" + esc(item.sourceUrl) + "</a></p>" : "";
      return "<section class=\"ask-source\"><p class=\"kicker\">지식자료</p><h3>" + esc(item.title) + "</h3><p class=\"exp-meta\">" + esc(item.knowledgeType || "자료") + " · 최종 확인 " + esc(item.lastVerifiedAt ? formatDate(item.lastVerifiedAt) : "없음") + "</p>" +
        (item.summary ? "<p class=\"ask-copy\">" + esc(item.summary) + "</p>" : "") +
        "<p class=\"ask-copy\">" + esc(item.content || "") + "</p>" +
        "<p>출처: " + esc(sourceBits.join(" · ") || "출처 이름 없음") + "</p>" + url + link + "</section>";
    }
    var fields = [["situation", "상황"], ["difficulty", "어려움"], ["action", "행동"], ["lesson", "교훈"]];
    var matched = fields.filter(function (pair) {
      return entry.keywords.some(function (word) { return askCompact(item[pair[0]]).indexOf(word) !== -1 && String(item[pair[0]] || "").trim(); });
    });
    if (!matched.length) matched = fields.filter(function (pair) { return String(item[pair[0]] || "").trim(); });
    return "<section class=\"ask-source\"><p class=\"kicker\">LIBRARY · 학생 경험</p><h3>" + esc(item.title) + "</h3><p class=\"field-hint\">이 내용은 학생 개인의 경험이며 학과의 공식 행정지침이 아닙니다.</p>" +
      matched.map(function (pair) { return "<p><strong>" + pair[1] + "</strong><br><span class=\"ask-copy\">" + esc(item[pair[0]]) + "</span></p>"; }).join("") +
      link + "</section>";
  }

  function askAnswerHtml(question, result, previousRefs) {
    var qaHref = "#/qa/new?text=" + encodeURIComponent(question);
    if (!result.items.length) {
      return "<p>아직 등록된 자료에서 질문에 대한 답을 찾지 못했어요.</p><p>Q&amp;A에 질문을 남겨 다른 학생들의 경험과 지식을 들어보는 건 어떨까요?</p><p><a class=\"btn btn-blue\" href=\"" + qaHref + "\">Q&amp;A에 질문 남기기 →</a></p>";
    }
    var fresh = {};
    result.items.forEach(function (entry) { fresh[entry.type + ":" + entry.id] = true; });
    var dropped = (previousRefs || []).some(function (ref) { return ref && ref.id && !fresh[ref.type + ":" + ref.id]; });
    var conflict = result.items.length > 1 ? "<p>여러 자료를 찾았어요. 내용이 서로 다를 수 있어 어느 하나가 맞다고 단정하지 않습니다. 원본을 각각 확인해 주세요.</p>" : "";
    var hidden = dropped ? "<p>이전에 참고했던 자료 중 지금은 공개되지 않거나 열람할 수 없는 항목은 빼 두었어요.</p>" : "";
    var refs = "<h3>참고한 지식</h3><ul class=\"plain-list\">" + result.items.map(function (entry) {
      var name = entry.type === "faq" ? entry.item.question : entry.item.title;
      return "<li>" + askTypeLabel(entry.type) + " — " + esc(name) + " <a href=\"" + askHref(entry.type, entry.id) + "\">상세 보기</a></li>";
    }).join("") + "</ul>";
    return "<p>등록된 자료에서 관련 내용을 찾았어요.</p>" + hidden + conflict +
      result.items.map(askSourceBlock).join("") + refs +
      "<p class=\"field-hint\">이 내용으로 부족하면 이어서 질문하거나 원본 자료를 확인해 주세요.</p>";
  }

  function askSuggestions(user) {
    var sources = askSources(user);
    var picks = [];
    function add(text) {
      if (!text || picks.length >= 4 || picks.indexOf(text) !== -1) return;
      if (searchAsk(text, user).items.length) picks.push(text);
    }
    add("동아리 활동 기록지 양식 보내줘");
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

  function askBubble(message, live) {
    var result = searchAsk(message.question, currentUser());
    return "<div class=\"ask-user\"><p>" + esc(message.question) + "</p></div>" +
      "<div class=\"ask-pip-row\"><img src=\"assets/pip-stand.png\" alt=\"\"><div class=\"ask-pip-body\"" + (live ? " data-ask-status tabindex=\"-1\"" : "") + ">" +
      askAnswerHtml(message.question, result, message.sourceReferences) + "</div></div>";
  }

  function renderAsk() {
    var thread = document.getElementById("ask-thread");
    var history = document.getElementById("ask-history");
    var side = document.getElementById("ask-side");
    var toggle = document.getElementById("ask-side-toggle");
    if (!thread || !history) return;
    if (side) side.classList.toggle("is-open", askUi.sideOpen === true);
    if (toggle) toggle.setAttribute("aria-expanded", askUi.sideOpen ? "true" : "false");
    var mine = myAsks();
    history.innerHTML = mine.length ? mine.map(function (item) {
      var latest = askMessages(item).slice(-1)[0];
      var label = latest ? latest.question : "질문";
      return "<div class=\"ask-history-row\"><button type=\"button\" class=\"btn btn-line ask-open\" data-ask-open=\"" + esc(item.conversationId) + "\" title=\"" + esc(label) + "\">" + esc(label) + "</button>" +
        "<button type=\"button\" class=\"btn btn-line\" data-ask-delete=\"" + esc(item.conversationId) + "\">삭제</button></div>";
    }).join("") : "<p class=\"empty\">아직 질문 기록이 없습니다.</p>";
    var clearBtn = document.getElementById("ask-clear");
    if (clearBtn) clearBtn.hidden = !mine.length;
    var active = mine.filter(function (item) { return item.conversationId === askUi.activeId; })[0] || null;
    var notice = askUi.notice ? "<p class=\"form-alert\" role=\"status\">" + esc(askUi.notice) + "</p>" : "";
    if (!active && !askUi.unsaved) {
      var suggestions = askSuggestions(currentUser());
      thread.innerHTML = notice + "<div class=\"ask-hero\"><img class=\"ask-hero-pip\" src=\"assets/pip-stand.png\" alt=\"질문을 기다리는 PIP\">" +
        "<h1 class=\"script ask-title\" lang=\"en\">Ask me anything!</h1><p class=\"ask-ko\">안녕하세요! PIP입니다.</p>" +
        "<p>궁금한 점이 있나요? 우리가 함께 쌓아온 지식에서 답을 찾아볼게요.</p>" +
        "<p class=\"field-hint\">현재 ASK PIP은 등록된 자료를 검색하여 관련 정보를 제공하는 프로토타입입니다.</p>" +
        (suggestions.length ? "<div class=\"ask-questions\">" + suggestions.map(function (text) {
          return "<button type=\"button\" data-ask-q=\"" + esc(text) + "\">" + esc(text) + "</button>";
        }).join("") + "</div>" : "") + "</div>";
    } else {
      var bubbles = active ? askMessages(active).map(function (message, index, list) {
        return askBubble(message, askUi.justSent && !askUi.unsaved && index === list.length - 1);
      }).join("") : "";
      if (askUi.unsaved) bubbles += askBubble(askUi.unsaved, true);
      thread.innerHTML = notice + bubbles;
    }
    var input = document.getElementById("ask-input");
    var send = document.getElementById("ask-send");
    if (input && document.activeElement !== input) input.value = askUi.draft || "";
    if (send && input) send.disabled = !input.value.trim();
    if (askUi.justSent) {
      var status = thread.querySelector("[data-ask-status]");
      if (status) status.focus();
      askUi.justSent = false;
    }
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

  function deleteAskConversation(id) {
    if (!window.confirm("이 질문 기록을 삭제할까요? 경험카드, 지식자료, Q&A 게시물은 삭제되지 않습니다.")) return;
    var me = currentUser().authorId;
    var before = state.asks.map(cloneRecord);
    state.asks = state.asks.filter(function (item) { return !(item.conversationId === id && item.userId === me); });
    if (!persistNamed("askMode", KEYS.ask, state.asks)) {
      state.asks = before;
      askUi.notice = "질문 기록을 삭제하지 못했습니다.";
    } else {
      if (askUi.activeId === id) askUi.activeId = "";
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
    if (route.path === "/studio/knowledge/new" || route.path === "/studio/knowledge/edit") return knowledgeFormHtml(route);
    return knowledgeListHtml(route.params);
  }

  function knowledgeListHtml(params) {
    var q = (params.get("q") || "").trim().toLowerCase();
    var cat = params.get("cat") || "";
    var vis = params.get("vis") || "";
    var type = params.get("type") || "";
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
      if (type && item.knowledgeType !== type) return false;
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
      return "<article class=\"qa-row\"><div><p class=\"exp-meta\">" + esc(item.knowledgeId) + "</p><a href=\"#/studio/knowledge/edit?id=" + esc(item.knowledgeId) + "\"><strong>" + esc(item.title) + "</strong></a>" +
        "<p class=\"exp-meta\">" + esc(item.category) + " · " + esc(item.knowledgeType) + " · " + esc(item.createdBy) + " · 확인 " + esc(item.lastVerifiedAt ? formatDate(item.lastVerifiedAt) : "없음") +
        " · " + esc(knowledgeStatusLabel(item)) + (knowledgeNeedsRefresh(item) ? " · 갱신 필요" : "") + "</p></div>" +
        "<a class=\"btn btn-line\" href=\"#/studio/knowledge/edit?id=" + esc(item.knowledgeId) + "\">관리</a></article>";
    }).join("") || "<div class=\"archive-empty\"><p>등록된 지식자료가 없습니다.</p></div>";
    return "<header class=\"studio-block\"><p class=\"kicker\">Knowledge Management</p><h1>지식자료 관리</h1><p>학생들에게 필요한 정보와 지식을 등록하고 관리합니다. 모의 권한입니다.</p>" +
      "<a class=\"btn btn-blue\" href=\"#/studio/knowledge/new\">+ 새 지식 등록</a></header>" +
      "<div class=\"stat-grid\">" + stats.map(function (item) { return "<article class=\"stat-card\"><h2>" + item[0] + "</h2><p>" + item[1] + "</p></article>"; }).join("") + "</div>" +
      "<form id=\"knowledge-search\" class=\"archive-tools\"><label>검색<input name=\"q\" type=\"search\" value=\"" + esc(params.get("q") || "") + "\"></label>" +
      "<label>카테고리<select name=\"cat\"><option value=\"\">전체</option>" + QA_CATEGORIES.map(function (name) { return "<option" + (cat === name ? " selected" : "") + ">" + esc(name) + "</option>"; }).join("") + "</select></label>" +
      "<label>공개 상태<select name=\"vis\"><option value=\"\">전체</option><option value=\"public\"" + (vis === "public" ? " selected" : "") + ">공개</option><option value=\"private\"" + (vis === "private" ? " selected" : "") + ">비공개</option><option value=\"refresh\"" + (vis === "refresh" ? " selected" : "") + ">갱신 필요</option></select></label>" +
      "<label>자료 유형<select name=\"type\"><option value=\"\">전체</option>" + KNOWLEDGE_TYPES.map(function (name) { return "<option" + (type === name ? " selected" : "") + ">" + esc(name) + "</option>"; }).join("") + "</select></label>" +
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
    var gate = gateRoute(route);
    if (gate.redirect && gate.redirect !== (location.hash || "#/")) {
      location.hash = gate.redirect;
      return;
    }
    if (gate.route) route = gate.route;
    document.body.classList.toggle("is-studio", route.view === "studio" && isAdmin());
    activateView(route.view);
    updateNav(route.nav);
    updateUserUi();
    document.title = route.title + " · P∞INFINITE";
    if (route.view === "home") renderHome();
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
    if (openCardId && !document.getElementById("card-modal").hidden) {
      var openRecord = findRecord(openCardId);
      if (openRecord && canView(openRecord, currentUser())) document.getElementById("card-modal-body").innerHTML = cardModalHtml(openRecord);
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

    document.getElementById("studio-user-btn").addEventListener("click", function () {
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

    document.addEventListener("click", function (event) {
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
      var cardBox = event.target.closest("[data-card-link]");
      var onTitle = event.target.closest(".exp-title");
      if (cardBox && (onTitle || !event.target.closest("a, button, input, select, textarea, label"))) {
        if (onTitle && (event.metaKey || event.ctrlKey || event.shiftKey)) return;
        event.preventDefault();
        openCardModal(cardBox.getAttribute("data-card-link"));
        return;
      }
      if (event.target.closest("#trace-ai-btn")) { runTraceAi(); return; }
      var download = event.target.closest("[data-download-file]");
      if (download) {
        var fileRecord = findRecord(download.getAttribute("data-record"));
        if (!currentUser().authorId) { needLogin(); return; }
        if (canDownloadFiles(fileRecord)) openStoredFile(fileRecord.recordId, download.getAttribute("data-download-file"), "detail-file-status");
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
    // V5: 드롭다운도 왼쪽 메뉴처럼 개인 활동 / 동아리 활동(누르면 너울·WHY NOT·행아웃 펼침) 구조.
    var clubToggle = document.getElementById("nav-club-toggle");
    var clubList = document.getElementById("nav-club-list");
    function setClubOpen(open) {
      clubList.hidden = !open;
      clubToggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
    clubToggle.addEventListener("click", function () { setClubOpen(clubList.hidden); });
    libBtn.addEventListener("click", function () {
      var open = libMenu.hidden;
      libMenu.hidden = !open;
      libBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        var route = parseRoute();
        var club = route.view === "results" ? (route.params.get("club") || "") : "";
        setClubOpen(club === "clubs" || !!clubShortLabel(club));
      }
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
      askUi.unsaved = null;
      askUi.draft = "";
      askUi.notice = "";
      askUi.justSent = false;
      render();
    });
    var askClear = document.getElementById("ask-clear");
    if (askClear) askClear.addEventListener("click", deleteAllAsks);
    var askView = document.getElementById("view-ask");
    if (askView) askView.addEventListener("click", function (event) {
      var suggest = event.target.closest("[data-ask-q]");
      if (suggest) {
        submitAsk(suggest.getAttribute("data-ask-q"));
        return;
      }
      var openBtn = event.target.closest("[data-ask-open]");
      if (openBtn) {
        askUi.activeId = openBtn.getAttribute("data-ask-open");
        askUi.unsaved = null;
        askUi.notice = "";
        askUi.sideOpen = false;
        render();
        return;
      }
      var deleteBtn = event.target.closest("[data-ask-delete]");
      if (deleteBtn) deleteAskConversation(deleteBtn.getAttribute("data-ask-delete"));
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

    document.getElementById("once-another").addEventListener("click", function () {
      onceSavedId = null;
      onceRouteKey = "";
      document.getElementById("once-submit").disabled = false;
      location.hash = "#/record";
    });

    document.getElementById("activity-template").addEventListener("input", function (event) {
      if (event.target.hasAttribute("data-form-key")) event.target.classList.remove("is-invalid");
    });
    document.addEventListener("click",function(event){var link=event.target.closest("[data-template-download]");if(link&&!canUseService()){event.preventDefault();location.hash="#/login?next="+encodeURIComponent("#/library");}});
    document.getElementById("once-form").addEventListener("submit", function (event) {
      event.preventDefault();
      saveOnce(event.target);
    });

    document.getElementById("once-form").addEventListener("change",function(event){if(event.target.name==="groupChoice" || event.target.name==="category")syncOnceChoices(this);});
    document.getElementById("once-form").elements.files.addEventListener("change", function () {
      this.form.elements.aiConsent.checked=false;
      var route = parseRoute();
      renderOnceFiles(findRecord(route.params.get("id") || ""));
    });

    document.getElementById("once-form").addEventListener("click", function (event) {
      var drop = event.target.closest("[data-drop-file]");
      var open = event.target.closest("[data-open-file]");
      var route = parseRoute();
      var id = route.params.get("id") || "";
      if (drop) {
        onceRemoved.push(drop.getAttribute("data-drop-file"));
        document.getElementById("once-form").elements.aiConsent.checked=false;
        renderOnceFiles(findRecord(id));
      }
      if (open && id) openStoredFile(id, open.getAttribute("data-open-file"));
    });

    document.getElementById("trace-root").addEventListener("click", function (event) {
      var saveBtn = event.target.closest("#trace-save");
      var previewBtn = event.target.closest("#trace-preview");
      var nextBtn = event.target.closest("#trace-next");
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

    document.getElementById("trace-root").addEventListener("input",function(){syncTraceRequired(document.getElementById("trace-form"));});
    document.getElementById("trace-root").addEventListener("submit", function (event) {
      if (!event.target || event.target.id !== "trace-form") return;
      event.preventDefault();
    });

    document.getElementById("card-modal-close").addEventListener("click", closePreview);
    document.getElementById("card-modal").addEventListener("click", function (event) {
      if (event.target.id === "card-modal") closePreview();
    });
    document.getElementById("leave-cancel").addEventListener("click", closeLeave);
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
      closePreview();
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
      if (recordId && !/^X\d+$/.test(recordId)) {
        messages.push("자료 번호는 X와 숫자 형식입니다.");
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

    window.addEventListener("hashchange", function () {
      onceSavedId = null;
      onceRouteKey = "";
      passportNotice = null;
      closePreview();
      closeLeave();
      state.focusOnRender = true;
      closeMenus();
      render();
      window.scrollTo(0, 0);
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
      row("A01", "지식관리 담당자", "admin", "지식관리 담당자"),
      row("A02", "플랫폼 운영 담당자", "admin", "플랫폼 운영 담당자")
    ];
  }

  function seedClubs() {
    var now = "2026-03-01T00:00:00.000Z";
    return [
      { clubId: "G01", name: "가상 정책연구학회", intro: "정책을 읽고 토론하는 가상 동아리입니다.", field: "정책", status: "active", listed: false, createdBy: "S01", createdAt: now, updatedAt: now },
      { clubId: "G02", name: "가상 행사기획팀", intro: "작은 행사의 준비 순서를 나누는 가상 동아리입니다.", field: "행사", status: "active", listed: false, createdBy: "S03", createdAt: now, updatedAt: now },
      { clubId: "WHY", name: "WHY NOT (진로학회)", intro: "", field: "진로학회", status: "active", listed: true, createdBy: "", createdAt: now, updatedAt: now },
      { clubId: "NEOUL", name: "너울 (정책학회)", intro: "", field: "정책학회", status: "active", listed: true, createdBy: "", createdAt: now, updatedAt: now },
      { clubId: "HANGOUT", name: "행아웃", intro: "", field: "", status: "active", listed: true, createdBy: "", createdAt: now, updatedAt: now }
    ];
  }

  function ensureDepartmentClubs() {
    if (state.clubsMode !== "ok") return;
    var changed = false;
    state.clubs.forEach(function (club) {
      if ((club.clubId === "G01" || club.clubId === "G02") && club.listed !== false) {
        club.listed = false;
        changed = true;
      }
    });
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
      { membershipId: "M01", userId: "S01", clubId: "G01", role: "leader", status: "active", startedAt: now },
      { membershipId: "M02", userId: "S02", clubId: "G01", role: "member", status: "active", startedAt: now },
      { membershipId: "M03", userId: "S03", clubId: "G02", role: "leader", status: "active", startedAt: now }
    ];
  }

  function seedRoles() {
    var now = "2026-03-01T00:00:00.000Z";
    return [
      { roleId: "R01", userId: "A01", role: "admin", status: "active", grantedBy: "seed", grantedAt: now },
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
    return { student: "학생", professor: "교수", admin: "운영 관리자", preview: "발표용 체험", guest: "방문자" }[role] || role;
  }

  function hashOf(route) {
    var query = route.params.toString();
    return "#" + route.path + (query ? "?" + query : "");
  }

  function gateRoute(route) {
    var user = currentUser();
    if (route.auth === "approved" && !canUseService(user)) return { redirect: user.authorId ? "#/pending" : "#/login" };
    if (route.auth === "verify" && (!user.authorId || user.accountStatus !== "email_pending")) return { redirect: user.authorId ? "#/pending" : "#/login" };
    if (route.view === "home" || route.view === "about" || route.view === "faq" || route.view === "privacy" || route.view === "auth") return {};
    // V4: 라이브러리 열람은 로그인 없이 가능하다. 기록 작성·다운로드·도움이 됐어요는 로그인이 필요하다.
    if (!user.authorId && (route.view === "library" || route.view === "results" || route.view === "detail")) return {};
    if (!user.authorId) return { redirect: "#/login?next=" + encodeURIComponent(hashOf(route)) };
    if (user.accountStatus !== "active") return { redirect: "#/pending" };
    if (route.view === "studio") return {};
    var recording = route.view === "record" || route.view === "once" || route.view === "trace" || route.view === "passport";
    if (recording && !canRecord(user)) {
      if (user.role === "professor") return { redirect: "#/faculty" };
      return { route: { path: route.path, params: route.params, view: "auth", nav: "", title: "이용 안내", section: "students-only", auth: "students-only" } };
    }
    if ((route.view === "clubs" || route.view === "archive") && user.role !== "student") {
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
    askUi.activeId = ""; askUi.unsaved = null; askUi.draft = ""; askUi.notice = ""; askUi.sideOpen = false; askUi.justSent = false;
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
        '<article class="flow-card"><p>이제 개인 기록과 학과 공개 자료를 이용할 수 있습니다. 동아리 가입은 필수가 아닙니다.</p><p><a class="btn btn-blue" href="#/">홈으로</a> <a class="btn btn-line" href="#/clubs">MY CLUBS</a></p></article>');
      return;
    }
    if (mode === "logout") {
      if (user.authorId) { logout(); return; }
      root.innerHTML = authShell("See you soon.", "로그아웃했습니다.",
        '<article class="flow-card"><p>기록과 북마크는 이 브라우저에 남아 있습니다.</p><p><a class="btn btn-blue" href="#/login">다시 로그인</a></p></article>');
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
        ["A01", "시연 관리자 · 지식관리 담당자"],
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

  function syncRecordLinks() {
    var select = document.getElementById("record-club");
    var links = [["record-direct", "direct"], ["record-material", "material"], ["record-template", "template"]];
    if (!select) return;
    var picked = document.querySelector('#record-scope input[name="recordScope"]:checked');
    var scope = picked ? picked.value : "personal";
    document.getElementById("record-club-wrap").hidden = scope !== "club";
    var tail = scope === "club" && select.value && !select.disabled ? "&scope=club&club=" + encodeURIComponent(select.value) : "&scope=personal";
    links.forEach(function (item) {
      var link = document.getElementById(item[0]);
      if (link) link.href = "#/once?mode=" + item[1] + tail;
    });
  }

  function recordClubs(userId) {
    // V4: 동아리 활동 기록은 너울 / WHY NOT / 행아웃 중 가입 승인된 동아리만.
    // V5: 소속 동아리는 너울 / WHY NOT / 행아웃 세 곳 모두 고를 수 있다.
    return DEPT_CLUBS.filter(function (item) { return !!findClub(item.clubId); });
  }

  function renderRecord() {
    var clubs = recordClubs(currentUser().authorId);
    var select = document.getElementById("record-club");
    var clubRadio = document.getElementById("record-scope-club");
    var note = document.getElementById("record-scope-note");
    if (!select || !clubRadio) return;
    select.innerHTML = clubs.map(function (club) {
      return '<option value="' + esc(club.clubId) + '">' + esc(club.label) + "</option>";
    }).join("");
    clubRadio.disabled = !clubs.length;
    select.disabled = !clubs.length;
    var wanted = parseRoute().params.get("club") || "";
    var personal = document.querySelector('#record-scope input[value="personal"]');
    if (parseRoute().params.get("scope") === "club" && clubs.some(function (club) { return club.clubId === wanted; })) {
      clubRadio.checked = true;
      select.value = wanted;
    } else if (personal) {
      personal.checked = true;
    }
    if (note) {
      note.hidden = !!clubs.length;
      note.textContent = clubs.length ? "" : "가입된 동아리가 없어 동아리 활동 기록은 선택할 수 없어요.";
    }
    syncRecordLinks();
  }

  function renderFaculty() {
    var root = document.getElementById("faculty-root");
    root.innerHTML = '<header class="page-intro"><p class="kicker">FACULTY</p><h1>허용된 운영 현황</h1><p>교수 계정으로 볼 수 있는 학과 공개 자료만 집계합니다. 학생 비공개 기록, 동아리 내부 자료, 개인 질문 기록은 포함하지 않습니다.</p></header><div class="stat-grid"><article class="stat-card"><h2>학과 공개 경험카드</h2><p>' + publicRecords().length + '</p></article></div><p><a class="btn btn-blue" href="#/library">LIBRARY 검색</a></p>';
  }

  function renderProfile() {
    var root = document.getElementById("profile-root");
    var user = currentUser();
    var member = findMember(user.authorId);
    if (!member) {
      root.innerHTML = '<article class="flow-card"><h1>로그인이 필요합니다.</h1><p><a class="btn btn-blue" href="#/login">LOGIN</a></p></article>';
      return;
    }
    var demo = /^(S|A|P|T)\d+$/.test(member.userId);
    root.innerHTML = '<header class="page-intro"><p class="kicker">MY PROFILE</p><h1>계정 설정</h1><p>' + esc(memberTypeText(user)) + '</p></header><form id="profile-form" class="flow-card"><p id="profile-alert" class="form-alert" role="status" hidden></p><label>닉네임<input name="displayName" maxlength="40" value="' + esc(member.displayName) + '"></label><p class="field-hint">실명, 학번, 메일, 비밀번호는 받지 않습니다. 회원 유형은 운영진이 부여하며 이 화면에서 바꿀 수 없습니다.</p><p>상태: ' + esc(accountLabel(member.accountStatus)) + '</p>' +
      (demo ? '<p class="field-hint">이 계정은 교육용 시연 계정입니다. 앞으로 가입하는 회원 계정과 구분됩니다.</p>' : '') +
      '<button class="btn btn-blue" type="submit">닉네임 저장</button></form>';
  }

  function saveProfileName(form) {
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
      "<h2>내가 소속된 동아리</h2>" + (mine.length ? '<div class="club-grid">' + mine.map(function (club) { return clubCard(club, user); }).join("") + "</div>" : '<p class="empty">아직 가입된 동아리가 없습니다. 개인 활동 기록은 동아리 없이도 남길 수 있습니다.</p>') +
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

  function membersAdminHtml(params) {
    var tab = params.get("tab") === "pending" ? "pending" : "all";
    var rows = state.members.filter(function (item) { return tab === "all" || item.accountStatus === "dept_pending"; });
    return '<header class="studio-block"><h1>회원관리</h1><p>가입 승인과 역할 부여는 운영 관리자만 할 수 있습니다. 교육용 모의 권한이며 실제 보안 접근통제가 아닙니다.</p></header><p><a href="#/studio/members">전체</a> · <a href="#/studio/members?tab=pending">학과 승인 대기</a></p><div class="table-wrap"><table class="data-table"><thead><tr><th>계정</th><th>이름</th><th>역할</th><th>상태</th><th>처리</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (item) {
        var buttons = "";
        if (item.accountStatus === "dept_pending") buttons += adminBtn("approve", item.userId, "승인") + adminBtn("reject", item.userId, "거절");
        if (item.accountStatus === "active" && item.userId !== currentUser().authorId) buttons += adminBtn("suspend", item.userId, "이용 정지");
        if (item.accountStatus === "suspended" || item.accountStatus === "rejected") buttons += adminBtn("restore", item.userId, "이용 복구");
        if (item.role === "student" && item.accountStatus === "active") buttons += adminBtn("professor", item.userId, "교수 권한") + adminBtn("admin", item.userId, "운영 권한");
        if (item.role !== "student" && item.userId !== currentUser().authorId && item.role !== "preview") buttons += adminBtn("student", item.userId, "학생으로");
        return "<tr><td>" + esc(item.userId) + "</td><td>" + esc(item.displayName) + "</td><td>" + esc(roleLabel(item.role)) + "</td><td>" + esc(accountLabel(item.accountStatus)) + "</td><td>" + buttons + "</td></tr>";
      }).join("") : '<tr><td colspan="5">표시할 회원이 없습니다.</td></tr>') +
      "</tbody></table></div>";
  }

  function adminBtn(action, id, label) {
    return '<button type="button" class="btn btn-line" data-member-action="' + action + '" data-id="' + esc(id) + '">' + label + "</button> ";
  }

  function clubsAdminHtml() {
    var pending = state.requests.filter(function (item) { return item.status === "pending" && (item.kind === "register" || item.kind === "leader"); });
    var clubs = state.clubs.slice();
    return '<header class="studio-block"><h1>동아리 관리</h1><p>등록 승인과 대표 지정은 운영 관리자가 합니다. 동아리 대표는 자기 동아리 회원만 승인합니다.</p></header><h2>승인 대기</h2>' +
      (pending.length ? pending.map(function (item) {
        var club = findClub(item.clubId);
        return '<article class="row-card"><span>' + (item.kind === "leader" ? "대표 변경" : "등록") + " · " + esc(club ? club.name : item.clubId) + '</span><span class="row-actions"><button type="button" class="btn btn-blue" data-club-action="approve" data-id="' + esc(item.requestId) + '">승인</button><button type="button" class="btn btn-line" data-club-action="reject" data-id="' + esc(item.requestId) + '">거절</button></span></article>';
      }).join("") : '<p class="empty">대기 중인 동아리 요청이 없습니다.</p>') +
      "<h2>동아리 목록</h2><div class=\"table-wrap\"><table class=\"data-table\"><thead><tr><th>동아리</th><th>상태</th><th>구성원</th><th>처리</th></tr></thead><tbody>" +
      clubs.map(function (club) {
        var count = state.memberships.filter(function (item) { return item.clubId === club.clubId && item.status === "active"; }).length;
        var close = club.status === "active" ? '<button type="button" class="btn btn-line" data-club-close="' + esc(club.clubId) + '">운영 종료</button>' : "";
        return "<tr><td>" + esc(club.name) + "</td><td>" + esc(club.status) + "</td><td>" + count + "</td><td>" + close + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<form id="assign-leader" class="flow-card"><h2>대표 지정</h2><label>동아리<select name="clubId">' + state.clubs.filter(function (club) { return club.status === "active"; }).map(function (club) {
        return '<option value="' + esc(club.clubId) + '">' + esc(club.name) + "</option>";
      }).join("") + '</select></label><label>학생 계정<input name="userId" maxlength="20" placeholder="S02"></label><button class="btn btn-blue" type="submit">대표로 지정</button></form>';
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
    if (!member || member.role === "preview") return;
    var snap = JSON.parse(JSON.stringify(member));
    var transaction = membershipSnapshot(["members", "roles"]);
    var now = stampNow();
    if (action === "approve" && member.accountStatus === "dept_pending") member.accountStatus = "active";
    else if (action === "reject" && (member.accountStatus === "dept_pending" || member.accountStatus === "email_pending")) member.accountStatus = "rejected";
    else if (action === "suspend" && member.accountStatus === "active" && member.userId !== currentUser().authorId) member.accountStatus = "suspended";
    else if (action === "restore" && (member.accountStatus === "suspended" || member.accountStatus === "rejected")) member.accountStatus = "active";
    else if (action === "professor" && member.role === "student" && member.accountStatus === "active") {
      member.role = "professor";
      member.duty = "교수";
      state.roles.push({ roleId: nextSerial(state.roles, "roleId", "R"), userId: member.userId, role: "professor", status: "active", grantedBy: currentUser().authorId, grantedAt: now });
    } else if (action === "admin" && member.role === "student" && member.accountStatus === "active") {
      member.role = "admin";
      member.duty = "운영 관리자";
      state.roles.push({ roleId: nextSerial(state.roles, "roleId", "R"), userId: member.userId, role: "admin", status: "active", grantedBy: currentUser().authorId, grantedAt: now });
    } else if (action === "student" && member.userId !== currentUser().authorId && member.role !== "student") {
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
    document.getElementById("studio-logout").addEventListener("click", logout);
    document.getElementById("record-scope").addEventListener("change", syncRecordLinks);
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
    document.getElementById("studio-main").addEventListener("click", function (event) {
      var memberBtn = event.target.closest("[data-member-action]");
      if (memberBtn) memberAdminAction(memberBtn.getAttribute("data-member-action"), memberBtn.getAttribute("data-id"));
      var clubBtn = event.target.closest("[data-club-action]");
      if (clubBtn) clubAdminAction(clubBtn.getAttribute("data-club-action"), clubBtn.getAttribute("data-id"));
      var closeBtn = event.target.closest("[data-club-close]");
      if (closeBtn) closeClub(closeBtn.getAttribute("data-club-close"));
    });
    document.getElementById("studio-main").addEventListener("submit", function (event) {
      if (event.target.id !== "assign-leader") return;
      event.preventDefault();
      assignLeader(event.target);
    });
  }

  loadAll();
  bind();
  render();
})();
