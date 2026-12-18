const STORAGE_KEY = "orbit.nanayawbhim.posts";
const pages = ["overview", "studio", "calendar", "engagement", "analytics", "assistant", "settings"];
let calendarDate = new Date();
let activeEngagementFilter = "comments";
let toastTimer;

const demoComments = [
  { name: "kofi.creates", initial: "K", color: "ca1", time: "2 hours ago", text: "Love this perspective! How did you get started?", video: "One thing I wish I knew earlier…", draft: "Thank you so much! I started by sharing what I was learning as I went. What kind of content are you creating?" },
  { name: "ama_daily", initial: "A", color: "ca2", time: "5 hours ago", text: "This is exactly what I needed to hear 🙌", video: "A little reminder for today", draft: "I'm really glad it resonated with you 🙌 What part felt most helpful?" },
  { name: "kwame.visuals", initial: "K", color: "ca3", time: "Yesterday", text: "Could you share more about your process?", video: "Come with me behind the scenes", draft: "Absolutely, I can share more! Is there a particular part of the process you want to see?" }
];
const demoCreators = [
  { name: "Abena Creates", handle: "@abena.creates", initial: "A", description: "Creative routines · storytelling · 24K followers", tags: ["Storytelling", "Creator life"] },
  { name: "Kojo On Camera", handle: "@kojo.oncamera", initial: "K", description: "Practical video tips · Ghana · 18K followers", tags: ["Video tips", "Community"] }
];

document.getElementById("dashboardDate").textContent = getFormattedDate(new Date(), { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase();

function getPosts() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(stored) ? stored.filter(post => post && post.id && post.title && post.date) : [];
  } catch (error) {
    console.error("Could not read locally saved content reminders.", error);
    return [];
  }
}
function savePosts(posts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch (error) {
    console.error("Could not save content reminders in this browser.", error);
    showToast("Could not save. Check your browser storage settings.");
    return false;
  }
  renderCalendar();
  renderUpcoming();
  return true;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}
function navigateTo(page) {
  if (!pages.includes(page)) return;
  document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === `page-${page}`));
  document.querySelectorAll(".nav-item[data-page]").forEach(button => button.classList.toggle("active", button.dataset.page === page));
  const active = document.querySelector(`.nav-item[data-page="${page}"]`);
  document.getElementById("breadcrumbCurrent").textContent = active ? active.textContent.trim().replace(/\d+$/, "").trim() : "Overview";
  document.getElementById("sidebar").classList.remove("open");
  if (page === "calendar") renderCalendar();
  if (page === "engagement") renderEngagement();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => navigateTo(button.dataset.page)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => navigateTo(button.dataset.go)));
document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("accountSwitcher").addEventListener("click", () => showToast("This workspace is set up for @nanayawbhim."));
document.getElementById("notificationButton").addEventListener("click", () => { navigateTo("engagement"); showToast("Here are your suggested replies to review."); });

function getFormattedDate(date, options) {
  return new Intl.DateTimeFormat(undefined, options).format(date);
}
function renderUpcoming() {
  const upcoming = getPosts().filter(post => new Date(post.date).getTime() >= Date.now()).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 3);
  const list = document.getElementById("upcomingList");
  if (!upcoming.length) {
    list.innerHTML = '<div class="empty-upcoming">Nothing planned yet. Add a reminder to make space for your next idea.</div>';
  } else {
    list.innerHTML = upcoming.map(post => {
      const date = new Date(post.date);
      return `<div class="upcoming-item"><span class="date-chip"><b>${date.getDate()}</b><small>${escapeHtml(getFormattedDate(date, { month: "short" }).toUpperCase())}</small></span><span class="upcoming-copy"><strong>${escapeHtml(post.title)}</strong><small>${escapeHtml(getFormattedDate(date, { weekday: "short", hour: "numeric", minute: "2-digit" }))} · Reminder</small></span><span class="upcoming-status">PLANNED</span></div>`;
    }).join("");
  }
  document.getElementById("calendarCount").textContent = getPosts().length;
}

function renderCalendar() {
  const year = calendarDate.getFullYear(), month = calendarDate.getMonth();
  document.getElementById("calendarMonth").textContent = getFormattedDate(calendarDate, { month: "long", year: "numeric" });
  const grid = document.getElementById("calendarGrid");
  const start = new Date(year, month, 1);
  const firstDay = new Date(year, month, 1 - start.getDay());
  const posts = getPosts();
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let html = weekdays.map(day => `<div class="calendar-weekday">${day}</div>`).join("");
  for (let i = 0; i < 42; i++) {
    const day = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + i);
    const isCurrentMonth = day.getMonth() === month;
    const isToday = day.toDateString() === new Date().toDateString();
    const dayPosts = posts.filter(post => new Date(post.date).toDateString() === day.toDateString());
    html += `<div class="calendar-day${isCurrentMonth ? "" : " muted"}${isToday ? " today" : ""}"><span class="day-number">${day.getDate()}</span>${dayPosts.slice(0, 2).map(post => `<span class="calendar-event" title="${escapeHtml(post.title)}">${escapeHtml(post.title)}</span>`).join("")}${dayPosts.length > 2 ? `<span class="calendar-event">+${dayPosts.length - 2} more</span>` : ""}</div>`;
  }
  grid.innerHTML = html;
  const sortedPosts = posts.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  document.getElementById("postCount").textContent = sortedPosts.length;
  document.getElementById("postList").innerHTML = sortedPosts.length ? sortedPosts.map(post => `<div class="planned-post"><span class="date-chip"><b>${new Date(post.date).getDate()}</b><small>${escapeHtml(getFormattedDate(new Date(post.date), { month: "short" }).toUpperCase())}</small></span><span class="post-meta"><strong>${escapeHtml(post.title)}</strong><small>${escapeHtml(getFormattedDate(new Date(post.date), { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))} · Manual publishing reminder</small></span><button type="button" class="post-delete" data-delete-post="${escapeHtml(post.id)}" aria-label="Delete ${escapeHtml(post.title)}">×</button></div>`).join("") : '<div class="no-posts">No reminders yet. Add a post idea and choose when you’d like to publish it.</div>';
  grid.setAttribute("aria-label", `Calendar for ${getFormattedDate(calendarDate, { month: "long", year: "numeric" })}`);
  document.querySelectorAll("[data-delete-post]").forEach(button => button.addEventListener("click", () => {
    savePosts(getPosts().filter(post => post.id !== button.dataset.deletePost));
    showToast("Reminder removed.");
  }));
}
document.getElementById("prevMonth").addEventListener("click", () => { calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1); renderCalendar(); });
document.getElementById("nextMonth").addEventListener("click", () => { calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1); renderCalendar(); });
document.getElementById("todayButton").addEventListener("click", () => { calendarDate = new Date(); renderCalendar(); });

const modal = document.getElementById("modalBackdrop");
function openScheduleModal(title = "", caption = "") {
  document.getElementById("scheduleForm").reset();
  document.getElementById("postTitle").value = title;
  document.getElementById("postCaption").value = caption;
  const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 1);
  document.getElementById("postDate").value = now.toISOString().slice(0, 16);
  modal.hidden = false;
  document.getElementById("postTitle").focus();
}
function closeModal() { modal.hidden = true; }
document.getElementById("addPostButton").addEventListener("click", () => openScheduleModal());
document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalCancel").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && !modal.hidden) closeModal(); });
document.getElementById("scheduleForm").addEventListener("submit", event => {
  event.preventDefault();
  const date = new Date(document.getElementById("postDate").value);
  if (!Number.isFinite(date.getTime()) || date.getTime() < Date.now()) {
    showToast("Choose a date and time in the future.");
    return;
  }
  const post = { id: (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`), title: document.getElementById("postTitle").value.trim(), date: date.toISOString(), caption: document.getElementById("postCaption").value.trim() };
  if (!post.title) return;
  if (savePosts([...getPosts(), post])) {
    closeModal();
    calendarDate = new Date(date.getFullYear(), date.getMonth(), 1);
    navigateTo("calendar");
    showToast("Local reminder saved. You’ll publish manually.");
  }
});

function renderStudioConcept(topic, duration, tone) {
  const cleanTopic = topic.trim() || "a lesson you recently learned";
  const safeTopic = escapeHtml(cleanTopic);
  const toneOpenings = {
    Conversational: `Can we talk about ${safeTopic}?`,
    Funny: `POV: you thought ${safeTopic} would be easy...`,
    Educational: `Here's one thing to know about ${safeTopic}.`,
    Storytelling: `I didn't expect this when I started thinking about ${safeTopic}.`,
    Motivational: `If you're figuring out ${safeTopic}, this is for you.`
  };
  const hook = toneOpenings[tone] || toneOpenings.Conversational;
  const script = duration === "15"
    ? `0–3s · Hook: “${hook}”\n3–10s · Share one specific, honest example or useful takeaway.\n10–15s · Close with a question: “What has your experience been?”`
    : duration === "60"
      ? `0–3s · Hook: “${hook}”\n3–15s · Set the scene: what were you trying to do?\n15–38s · Tell one clear story, with a specific detail people can picture.\n38–52s · Share what you learned or what you would try next.\n52–60s · Invite viewers to share their own experience.`
      : `0–3s · Hook: “${hook}”\n3–10s · Set up the situation in one sentence.\n10–22s · Share a specific moment, example, or useful step.\n22–27s · Say what you learned or what surprised you.\n27–30s · Ask viewers a genuine question.`;
  const caption = `A little about ${cleanTopic.toLowerCase()} 💭 What’s your take?`;
  const hashtags = ["#" + cleanTopic.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word.replace(/[^\p{L}\p{N}]/gu, "")).join(""), "#CreatorJourney", "#LearnTogether", "#TikTokCreators"].filter(tag => tag !== "#");
  const container = document.getElementById("studioOutput");
  container.innerHTML = `<div class="generated-content"><div class="generated-top"><span class="ai-badge">✧ CONCEPT DRAFT</span><button class="text-button" type="button" id="newConcept">↻ Try another</button></div><div class="generated-block"><span class="generated-label">VIDEO CONCEPT · ${duration} SEC</span><h3>${safeTopic}</h3><p>Build a ${tone.toLowerCase()} video around one real moment or useful insight from your own experience.</p></div><div class="generated-block"><span class="generated-label">OPENING HOOK</span><p class="hook-copy">“${escapeHtml(hook)}”</p></div><div class="generated-block"><span class="generated-label">SCRIPT BEATS</span><p class="script-copy">${escapeHtml(script)}</p></div><div class="generated-block"><span class="generated-label">CAPTION</span><p id="captionDraft">${escapeHtml(caption)}</p></div><div class="generated-block"><span class="generated-label">HASHTAG IDEAS</span><div class="hashtag-pills">${hashtags.map(tag => `<span>${escapeHtml(tag)}</span>`).join("")}</div></div><div class="generated-actions"><button class="outline-button" type="button" id="copyCaption">Copy caption</button><button class="primary-button" type="button" id="scheduleConcept">＋ Add reminder</button></div><p class="disclaimer">A creative starting point generated in your browser. Not live trend research or a performance guarantee.</p></div>`;
  document.getElementById("copyCaption").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(caption); showToast("Caption copied."); }
    catch (error) { console.error("Clipboard copy failed.", error); showToast("Clipboard access unavailable. Copy the caption manually."); }
  });
  document.getElementById("scheduleConcept").addEventListener("click", () => openScheduleModal(cleanTopic, caption));
  document.getElementById("newConcept").addEventListener("click", () => renderStudioConcept(cleanTopic, duration, tone));
}
document.getElementById("generateButton").addEventListener("click", () => renderStudioConcept(document.getElementById("topicInput").value, document.getElementById("formatSelect").value, document.getElementById("toneSelect").value));
document.querySelectorAll(".example-chip").forEach(button => button.addEventListener("click", () => {
  document.getElementById("topicInput").value = button.textContent;
  renderStudioConcept(button.textContent, document.getElementById("formatSelect").value, document.getElementById("toneSelect").value);
}));

function renderEngagement() {
  const content = document.getElementById("engagementContent");
  if (activeEngagementFilter === "comments") {
    content.innerHTML = `<div class="engagement-list">${demoComments.map(comment => `<article class="engagement-card"><span class="comment-avatar ${comment.color}">${comment.initial}</span><div class="engagement-main"><div class="engagement-author"><strong>@${comment.name}</strong><small>· ${comment.time}</small></div><p class="comment-text">${escapeHtml(comment.text)}</p><span class="on-video">On: ${escapeHtml(comment.video)}</span><div class="reply-box"><label for="reply-${comment.name}">SUGGESTED REPLY · EDIT BEFORE SENDING</label><textarea id="reply-${comment.name}">${escapeHtml(comment.draft)}</textarea><div class="reply-actions"><button class="small-action copy-reply" type="button" data-reply="${comment.name}">Copy draft</button><button class="small-action send-manual" type="button" data-open-profile="${comment.name}">Open TikTok to reply ↗</button></div></div></div></article>`).join("")}</div>`;
    content.querySelectorAll(".copy-reply").forEach(button => button.addEventListener("click", async () => {
      const text = document.getElementById(`reply-${button.dataset.reply}`).value;
      try { await navigator.clipboard.writeText(text); showToast("Reply draft copied. Review and send it yourself."); }
      catch (error) { console.error("Clipboard copy failed.", error); showToast("Clipboard access unavailable. Copy the reply manually."); }
    }));
    content.querySelectorAll("[data-open-profile]").forEach(button => button.addEventListener("click", () => {
      window.open("https://www.tiktok.com/@nanayawbhim", "_blank", "noopener,noreferrer");
      showToast("Review the comment and post your reply manually on TikTok.");
    }));
  } else {
    content.innerHTML = `<div class="engagement-list">${demoCreators.map((creator, index) => `<article class="engagement-card creator-card"><span class="creator-avatar">${creator.initial}</span><div class="creator-info"><strong>${creator.name} <span class="on-video">${creator.handle}</span></strong><p>${creator.description}</p><div class="creator-tags">${creator.tags.map(tag => `<span>${tag}</span>`).join("")}</div></div><div class="creator-actions"><button type="button" class="small-action creator-review" data-creator="${index}">View profile ↗</button><button type="button" class="small-action send-manual collab-draft" data-creator="${index}">Draft outreach</button></div></article>`).join("")}<p class="disclaimer">Creator examples are fictional placeholders. Discovery requires approved API access; no live search or scraping is performed.</p></div>`;
    content.querySelectorAll(".creator-review").forEach(button => button.addEventListener("click", () => showToast("Demo creator profile. Live discovery is not connected.")));
    content.querySelectorAll(".collab-draft").forEach(button => button.addEventListener("click", () => {
      const creator = demoCreators[Number(button.dataset.creator)];
      const draft = `Hi ${creator.name}! I enjoy your content about ${creator.tags[0].toLowerCase()}. Would you be open to exploring a collaboration idea together?`;
      navigator.clipboard.writeText(draft).then(() => showToast("Outreach draft copied. Review before sending."), error => { console.error("Clipboard copy failed.", error); showToast(draft); });
    }));
  }
}
document.querySelectorAll(".eng-tab").forEach(button => button.addEventListener("click", () => {
  activeEngagementFilter = button.dataset.filter;
  document.querySelectorAll(".eng-tab").forEach(tab => tab.classList.toggle("active", tab === button));
  renderEngagement();
}));

function addMessage(text, sender) {
  const messages = document.getElementById("chatMessages");
  const wrapper = document.createElement("div");
  wrapper.className = `message ${sender === "user" ? "user-message" : "assistant-message"}`;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = sender === "user" ? "N" : "✧";
  const body = document.createElement("div");
  body.className = "message-body";
  const author = document.createElement("span");
  author.className = "message-author";
  author.textContent = sender === "user" ? "You" : "Orbit";
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  const time = document.createElement("small");
  time.textContent = "Now";
  body.append(author, paragraph, time);
  wrapper.append(avatar, body);
  messages.append(wrapper);
  messages.scrollTop = messages.scrollHeight;
}
function assistantResponse(message) {
  const text = message.toLowerCase();
  if (/idea|viral|concept|video/.test(text)) return "Here are 10 ideas to adapt to your niche:\n1. A small moment that changed how you see something.\n2. A behind-the-scenes look at how you make or learn something.\n3. A practical tip you wish you had heard sooner.\n4. A common beginner mistake—and what you’d do instead.\n5. Answer a question people often ask you.\n6. Tell the story behind something you use or create.\n7. Share a before-and-after with the steps in between.\n8. React to a popular opinion with your honest experience.\n9. Show a routine, tool, or process viewers rarely see.\n10. Ask your audience to choose between two ideas for your next video.\n\nOpen Content studio to turn one into a short script. No idea can guarantee virality—specific, original storytelling is a good place to start.";
  if (/caption|hashtag|hook/.test(text)) return "Try a caption that sounds like you: “A little thing I learned about [your topic] this week. What’s something you wish you knew sooner?” Pair it with a few relevant topic tags and a community tag. Check TikTok’s Creative Center for live trends; trend data isn’t connected in this demo.";
  if (/follower|growth|analytic|view|performance|engagement/.test(text)) return "I can’t see live account analytics in this demo. Once an approved TikTok API integration is connected, compare views, watch time, shares, comments, and follows across posts. Look for repeatable patterns—not a single viral outlier. The numbers currently shown in Analytics are illustrative.";
  if (/creator|collab|niche|audience/.test(text)) return "A good collaboration starts with shared audience interests and a clear reason to create together. Look for creators whose public content genuinely overlaps with yours, and personalize your outreach. The discovery cards here are fictional placeholders until live, authorized discovery is available.";
  if (/time|schedule|post/.test(text)) return "Use your account’s audience activity insights to test a few posting windows, then compare results over several weeks. I don’t have live audience activity data here. You can save local publishing reminders in the Content calendar; posting itself stays manual.";
  if (/reply|comment/.test(text)) return "A warm reply often acknowledges what they said and asks one genuine follow-up. Visit Engagement to edit sample reply drafts. Nothing is posted automatically—review and send any response yourself.";
  return "I can help brainstorm video ideas, captions, hooks, posting experiments, or thoughtful replies. Tell me your topic and the audience you hope to reach. I don’t have live TikTok data or external AI/API access in this demo, so account-specific figures are illustrative.";
}
document.getElementById("chatForm").addEventListener("submit", event => {
  event.preventDefault();
  const input = document.getElementById("chatInput");
  const message = input.value.trim();
  if (!message) return;
  addMessage(message, "user");
  input.value = "";
  const aiEndpoint = window.ORBIT_CONFIG && window.ORBIT_CONFIG.aiApiEndpoint;
  if (!aiEndpoint) {
    setTimeout(() => addMessage(assistantResponse(message), "assistant"), 240);
    return;
  }
  fetch(aiEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, account: "@nanayawbhim" })
  }).then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data && typeof data.error === "string" ? data.error : `AI endpoint returned ${response.status}`);
    if (!data || typeof data.reply !== "string") throw new Error("AI endpoint returned an invalid response");
    addMessage(data.reply, "assistant");
  }).catch(error => {
    console.error("Live AI request failed.", error);
    addMessage(`Live AI request failed: ${error.message}. You can continue using local planning tools.`, "assistant");
  });
});
document.querySelectorAll(".prompt-chip").forEach(button => button.addEventListener("click", () => {
  document.getElementById("chatInput").value = button.textContent;
  document.getElementById("chatForm").requestSubmit();
}));

document.getElementById("connectButton").addEventListener("click", () => {
  const tiktokEndpoint = window.ORBIT_CONFIG && window.ORBIT_CONFIG.tiktokApiEndpoint;
  if (tiktokEndpoint) {
    window.location.assign(tiktokEndpoint);
    return;
  }
  window.open("https://developers.tiktok.com/", "_blank", "noopener,noreferrer");
  showToast("Setup guide opened. Never enter your TikTok password into this app.");
});
document.getElementById("chartRange").addEventListener("change", event => {
  document.querySelector(".chart-total").innerHTML = event.target.value === "Last 7 days" ? '284,620 <small>total views</small>' : event.target.value === "Last 30 days" ? '1.02M <small>total views · demo</small>' : '2.87M <small>total views · demo</small>';
});
renderUpcoming();
renderCalendar();
renderEngagement();
