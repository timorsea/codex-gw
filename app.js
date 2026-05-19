const documents = [
  { id: 1, code: "办发〔2026〕08号", title: "关于年度重点项目推进安排的通知", unit: "综合办公室", category: "通知", date: "2026-05-12", status: "待阅", due: "今日 17:00" },
  { id: 2, code: "党政〔2026〕16号", title: "关于加强内部协同审批效率的意见", unit: "党委办公室", category: "意见", date: "2026-05-10", status: "待阅", due: "明日 10:00" },
  { id: 3, code: "人资〔2026〕21号", title: "关于组织干部培训报名的函", unit: "人力资源部", category: "函", date: "2026-04-29", status: "已阅", due: "已完成" },
  { id: 4, code: "财务〔2026〕11号", title: "关于预算调整事项的请示", unit: "财务部", category: "请示", date: "2026-05-02", status: "已阅", due: "已完成" },
  { id: 5, code: "法务〔2026〕05号", title: "关于合同归档标准化管理的通知", unit: "法务部", category: "通知", date: "2026-05-15", status: "待阅", due: "今日 15:30" },
  { id: 6, code: "纪检〔2026〕03号", title: "关于节前纪律提醒的通报", unit: "纪检办公室", category: "通报", date: "2026-04-18", status: "已阅", due: "已完成" }
];

const approvals = [
  { title: "年度重点项目推进安排", owner: "综合办公室", percent: 66, status: "部门领导审批中" },
  { title: "预算调整事项请示", owner: "财务部", percent: 88, status: "总经理审批中" },
  { title: "合同归档标准化管理", owner: "法务部", percent: 42, status: "会签中" }
];

const approvalSteps = [
  { name: "经办人员提交", person: "李明", status: "已提交" },
  { name: "部门负责人审批", person: "周主任", status: "已同意" },
  { name: "分管领导审批", person: "王总", status: "办理中" },
  { name: "办公室归档", person: "综合办公室", status: "待处理" }
];

const sealRecords = [
  { code: "YZ-202605-001", title: "供应商框架协议", audit: "已审核", register: "已登记", time: "2026-05-16 09:30" },
  { code: "YZ-202605-002", title: "战略合作备忘录", audit: "审核中", register: "待登记", time: "2026-05-16 14:20" },
  { code: "YZ-202605-003", title: "银行账户资料", audit: "已审核", register: "已登记", time: "2026-05-17 10:15" }
];

const permissions = [
  ["办公室管理员", "全流程配置、模板维护、台账导出"],
  ["部门领导", "阅件批件、审批意见、督办查看"],
  ["经办人员", "发起批件、用印申请、查询导出"],
  ["印章审核员", "用印审核、用印登记、记录台账"]
];

const templates = ["通知模板", "请示模板", "函件模板", "会议纪要模板"];

const titleMap = {
  dashboard: "公文工作台",
  reading: "阅件模块",
  search: "查件模块",
  approval: "批件模块",
  seal: "用印管理",
  admin: "系统配置"
};

let readingTab = "pending";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2400);
}

function switchView(viewId) {
  $$(".view").forEach((view) => view.classList.toggle("active", view.id === viewId));
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === viewId));
  $("#viewTitle").textContent = titleMap[viewId];
}

function renderDashboard() {
  $("#overdueList").innerHTML = documents
    .filter((doc) => doc.status === "待阅")
    .map((doc) => `
      <article class="timeline-item">
        <strong>${doc.title}</strong>
        <span>${doc.unit} · ${doc.code}</span>
        <small>阅件提醒：${doc.due}</small>
      </article>
    `)
    .join("");

  $("#progressStack").innerHTML = approvals
    .map((item) => `
      <article class="progress-item">
        <strong>${item.title}</strong>
        <span>${item.owner} · ${item.status}</span>
        <div class="bar" aria-label="审批进度"><span style="width:${item.percent}%"></span></div>
      </article>
    `)
    .join("");
}

function renderReading() {
  const map = { pending: "待阅公文", read: "已阅公文", remind: "阅件提醒" };
  $("#readingTitle").textContent = map[readingTab];

  const rows = documents.filter((doc) => {
    if (readingTab === "pending") return doc.status === "待阅";
    if (readingTab === "read") return doc.status === "已阅";
    return doc.status === "待阅";
  });

  $("#readingTable").innerHTML = rows
    .map((doc) => `
      <tr>
        <td><input type="checkbox" data-read-id="${doc.id}" aria-label="选择${doc.title}" /></td>
        <td>${doc.title}</td>
        <td>${doc.unit}</td>
        <td><span class="tag">${doc.category}</span></td>
        <td>${doc.date}</td>
        <td><span class="status-pill">${readingTab === "remind" ? doc.due : doc.status}</span></td>
      </tr>
    `)
    .join("");
}

function setupSearchFilters() {
  const categories = [...new Set(documents.map((doc) => doc.category))];
  $("#categoryFilter").innerHTML = '<option value="">全部分类</option>' + categories.map((category) => `<option value="${category}">${category}</option>`).join("");
}

function renderSearch() {
  const keyword = $("#keywordInput").value.trim().toLowerCase();
  const category = $("#categoryFilter").value;
  const month = $("#dateFilter").value;
  const code = $("#codeFilter").value.trim().toLowerCase();

  const rows = documents.filter((doc) => {
    const keywordMatch = !keyword || [doc.title, doc.code, doc.unit].some((value) => value.toLowerCase().includes(keyword));
    const categoryMatch = !category || doc.category === category;
    const monthMatch = !month || doc.date.startsWith(month);
    const codeMatch = !code || doc.code.toLowerCase().includes(code);
    return keywordMatch && categoryMatch && monthMatch && codeMatch;
  });

  $("#searchTable").innerHTML = rows
    .map((doc) => `
      <tr>
        <td>${doc.code}</td>
        <td>${doc.title}</td>
        <td><span class="tag">${doc.category}</span></td>
        <td>${doc.unit}</td>
        <td>${doc.date}</td>
        <td><button class="ghost-btn" data-doc="${doc.id}">精准查看</button></td>
      </tr>
    `)
    .join("") || '<tr><td colspan="6">未查询到匹配公文</td></tr>';
}

function renderApprovalFlow() {
  $("#approvalFlow").innerHTML = approvalSteps
    .map((step, index) => `
      <article class="flow-step">
        <span class="flow-index">${index + 1}</span>
        <div>
          <strong>${step.name}</strong>
          <p>${step.person}</p>
        </div>
        <span class="status-pill">${step.status}</span>
      </article>
    `)
    .join("");
}

function renderSealTable() {
  $("#sealTable").innerHTML = sealRecords
    .map((item) => `
      <tr>
        <td>${item.code}</td>
        <td>${item.title}</td>
        <td><span class="status-pill">${item.audit}</span></td>
        <td>${item.register}</td>
        <td>${item.time}</td>
      </tr>
    `)
    .join("");
}

function renderAdmin() {
  $("#permissionList").innerHTML = permissions
    .map(([role, scope]) => `
      <article class="permission-item">
        <strong>${role}</strong>
        <span>${scope}</span>
      </article>
    `)
    .join("");

  $("#templateList").innerHTML = templates
    .map((template) => `
      <article class="template-item">
        <strong>${template}</strong>
        <button class="ghost-btn" data-template="${template}">套用</button>
      </article>
    `)
    .join("");
}

function exportData(filename, rows) {
  const content = rows.map((row) => row.join(",")).join("\n");
  const blob = new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
  showToast(`${filename} 已生成`);
}

function bindEvents() {
  $$(".nav-item").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.view)));
  $$("[data-view-shortcut]").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.viewShortcut)));

  $$(".tab").forEach((button) => {
    button.addEventListener("click", () => {
      readingTab = button.dataset.readingTab;
      $$(".tab").forEach((tab) => tab.classList.toggle("active", tab === button));
      renderReading();
    });
  });

  $("#markSelectedRead").addEventListener("click", () => {
    const selected = $$("[data-read-id]:checked").map((box) => Number(box.dataset.readId));
    documents.forEach((doc) => {
      if (selected.includes(doc.id)) doc.status = "已阅";
    });
    renderReading();
    renderDashboard();
    showToast(selected.length ? `已标记 ${selected.length} 件公文为已阅` : "请选择需要标记的公文");
  });

  ["#keywordInput", "#categoryFilter", "#dateFilter", "#codeFilter"].forEach((selector) => {
    $(selector).addEventListener("input", renderSearch);
  });

  $("#submitApproval").addEventListener("click", () => showToast("批件已提交，多级审批流程已启动"));
  $("#rejectApproval").addEventListener("click", () => showToast("已驳回至经办人员，可重新提交"));
  $("#submitSeal").addEventListener("click", () => {
    const form = new FormData($("#sealForm"));
    sealRecords.unshift({
      code: `YZ-202605-${String(sealRecords.length + 1).padStart(3, "0")}`,
      title: form.get("title"),
      audit: "审核中",
      register: "待登记",
      time: "2026-05-17 16:30"
    });
    renderSealTable();
    showToast("用印申请已提交审核");
  });

  $("#newTemplate").addEventListener("click", () => {
    templates.push(`自定义模板 ${templates.length + 1}`);
    renderAdmin();
    showToast("公文模板已新增");
  });

  $("#saveCc").addEventListener("click", () => showToast("流程抄送设置已保存"));
  $("#urgeAll").addEventListener("click", () => showToast("已向逾期责任人发送督办提醒"));
  $("#roleSelect").addEventListener("change", (event) => showToast(`当前权限已切换为：${event.target.selectedOptions[0].textContent}`));

  $("#exportSearch").addEventListener("click", () => exportData("公文查询结果.csv", [["文号", "标题", "分类", "单位", "日期"], ...documents.map((doc) => [doc.code, doc.title, doc.category, doc.unit, doc.date])]));
  $("#exportApproval").addEventListener("click", () => exportData("批件审批进度.csv", [["节点", "人员", "状态"], ...approvalSteps.map((step) => [step.name, step.person, step.status])]));
  $("#exportSeal").addEventListener("click", () => exportData("用印记录台账.csv", [["登记号", "事项", "审核", "登记", "时间"], ...sealRecords.map((row) => [row.code, row.title, row.audit, row.register, row.time])]));

  $$("[data-export]").forEach((button) => button.addEventListener("click", () => showToast(`${button.textContent}任务已加入文件导出队列`)));
  document.addEventListener("click", (event) => {
    const docButton = event.target.closest("[data-doc]");
    const templateButton = event.target.closest("[data-template]");
    if (docButton) showToast(`已打开公文详情：${documents.find((doc) => doc.id === Number(docButton.dataset.doc)).title}`);
    if (templateButton) showToast(`已套用${templateButton.dataset.template}`);
  });
}

function init() {
  setupSearchFilters();
  renderDashboard();
  renderReading();
  renderSearch();
  renderApprovalFlow();
  renderSealTable();
  renderAdmin();
  bindEvents();
}

init();
