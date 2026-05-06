const API_URL =
  "http://20.207.122.201/evaluation-service/notifications";

// AUTH ELEMENTS

// Removed to fix bugs - elements not in HTML

// NOTIFICATION ELEMENTS

const container =
  document.getElementById(
    "notificationContainer"
  );

const loader =
  document.getElementById("loader");

const limitInput =
  document.getElementById("limitInput");

const typeFilter =
  document.getElementById("typeFilter");

const allBtn =
  document.getElementById("allBtn");

const priorityBtn =
  document.getElementById("priorityBtn");

const markAllReadBtn =
  document.getElementById("markAllReadBtn");

const prevPage =
  document.getElementById("prevPage");

const nextPage =
  document.getElementById("nextPage");

const pageNumber =
  document.getElementById("pageNumber");

// STATE

let page = 1;

let currentView = "all";

let viewedNotifications =
  JSON.parse(
    localStorage.getItem(
      "viewedNotifications"
    )
  ) || [];

let currentNotifications = [];

// LOGGER

// Removed inline logger to use imported loggerMiddleware

// PRIORITY WEIGHTS

const PRIORITY_WEIGHTS = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

// PRIORITY CALCULATION

function calculatePriorityScore(
  notification
) {

  const weight =
    PRIORITY_WEIGHTS[
      notification.Type
    ] || 0;

  const currentTime =
    new Date().getTime();

  const notificationTime =
    new Date(
      notification.Timestamp
    ).getTime();

  const minutesOld =
    (currentTime -
      notificationTime) /
    (1000 * 60);

  return (
    weight * 1000 +
    Math.max(
      0,
      100 - minutesOld
    )
  );
}

// FETCH NOTIFICATIONS

async function fetchNotifications() {

  try {

    loader.style.display =
      "block";

    const limit =
      limitInput.value;

    const type =
      typeFilter.value;

    let url =
      `${API_URL}?page=${page}&limit=${limit}`;

    if (type) {
      url +=
        `&notification_type=${type}`;
    }

    loggerMiddleware(
      "FETCH_STARTED",
      url
    );

    const response =
      await fetch(url, {
        method: "GET",

        headers: {
          Authorization:
            "Bearer test-token",
        },
      });

    const data =
      await response.json();

    let notifications =
      data.notifications || [];

    if (
      currentView ===
      "priority"
    ) {

      notifications =
        notifications
          .sort(
            (a, b) =>
              calculatePriorityScore(
                b
              ) -
              calculatePriorityScore(
                a
              )
          )
          .slice(0, limit);
    }

    renderNotifications(
      notifications
    );

    currentNotifications = notifications;

  } catch (error) {

    console.log(error);

    container.innerHTML = `
      <h2>
        Failed to Load Notifications
      </h2>
    `;

  } finally {

    loader.style.display =
      "none";
  }
}

// RENDER NOTIFICATIONS

function renderNotifications(
  notifications
) {

  container.innerHTML = "";

  notifications.forEach(
    (notification) => {

      const card =
        document.createElement(
          "div"
        );

      card.className =
        "notification-card";

      card.dataset.id = notification.ID;

      const viewed =
        viewedNotifications.includes(
          notification.ID
        );

      if (viewed) {
        card.classList.add(
          "viewed"
        );
      }

      card.innerHTML = `
        <div class="top-row">

          <h3>
            ${notification.Message}
          </h3>

          ${
            !viewed
              ? `<span class="new-badge">
                    NEW
                 </span>`
              : ""
          }

        </div>

        <div class="notification-type">
          ${notification.Type}
        </div>

        <div class="notification-time">
          ${notification.Timestamp}
        </div>

        <div class="priority-score">
          Priority Score:
          ${calculatePriorityScore(
            notification
          ).toFixed(2)}
        </div>
      `;

      card.addEventListener(
        "click",
        () => {

          if (!viewed) {

            viewedNotifications.push(
              notification.ID
            );

            localStorage.setItem(
              "viewedNotifications",
              JSON.stringify(
                viewedNotifications
              )
            );

            card.classList.add(
              "viewed"
            );
          }
        }
      );

      container.appendChild(card);
    }
  );
}

// BUTTONS

allBtn.addEventListener(
  "click",
  () => {

    currentView = "all";

    fetchNotifications();
  }
);

priorityBtn.addEventListener(
  "click",
  () => {

    currentView = "priority";

    fetchNotifications();
  }
);

// Mark All as Read

markAllReadBtn.addEventListener(
  "click",
  () => {
    currentNotifications.forEach(notification => {
      if (!viewedNotifications.includes(notification.ID)) {
        viewedNotifications.push(notification.ID);
      }
    });
    localStorage.setItem('viewedNotifications', JSON.stringify(viewedNotifications));
    renderNotifications(currentNotifications);
    loggerMiddleware("MARK_ALL_READ");
  }
);

// FILTERS

limitInput.addEventListener(
  "change",
  () => {

    page = 1;

    fetchNotifications();
  }
);

typeFilter.addEventListener(
  "change",
  () => {

    page = 1;

    fetchNotifications();
  }
);

// PAGINATION

prevPage.addEventListener(
  "click",
  () => {

    if (page > 1) {

      page--;

      pageNumber.innerText =
        `Page ${page}`;

      fetchNotifications();
    }
  }
);

nextPage.addEventListener(
  "click",
  () => {

    page++;

    pageNumber.innerText =
      `Page ${page}`;

    fetchNotifications();
  }
);

// AUTO REFRESH

setInterval(() => {

  if (
    localStorage.getItem(
      "isLoggedIn"
    )
  ) {

    fetchNotifications();
  }

}, 20000);