const countryDropdown = document.getElementById("countries");
const yearInput = document.getElementById("yearInput");
const resultsDiv = document.getElementById("results");
const historyButtonsDiv = document.getElementById("historyButtons");
const clearHistoryBtn = document.getElementById("clearHistory");
const monthFilter = document.getElementById("monthFilter");
const typeFilter = document.getElementById("typeFilter");
const exportBtn = document.getElementById("exportCSV");
let searchHistory = [];
let allHolidays = [];

fetch("https://date.nager.at/api/v3/AvailableCountries")
    .then(response => {
        if (!response.ok) throw new Error("Network response not ok");
        return response.json();
    })
    .then(countries => {
        countries.forEach(country => {
            const option = document.createElement("option");
            option.value = country.countryCode;
            option.textContent = country.name;
            countryDropdown.append(option);
        });
    })
    .catch(error => console.error("Error fetching countries:", error));

function submitForm(event) {
    event.preventDefault();

    const selectedCountry = countryDropdown.value;
    const selectedYear = yearInput.value;

    if (!selectedCountry || !selectedYear) {
        showWelcomeScreen();
        alert("Please select a country and enter a year.");
        return;
    }
    addToHistory(selectedCountry, selectedYear);

    resultsDiv.innerHTML = `<p class="text-center text-indigo-500 font-semibold">Loading holidays...</p>`;

    const apiUrl = `https://date.nager.at/api/v3/PublicHolidays/${selectedYear}/${selectedCountry}`;

    fetch(apiUrl)
        .then(response => {
            if (!response.ok) throw new Error("Network response not ok");
            return response.json();
        })
        .then(data => {
            allHolidays = data;
            populateFilters(data);
            displayHolidays(data);
            
        })
        .catch(error => {
            console.error("Error fetching holidays:", error);
            resultsDiv.innerHTML = `<p class="text-red-500 font-semibold">Error fetching holidays. Try again.</p>`;
        });
}
function populateFilters(holidays) {
  monthFilter.innerHTML = `<option value="">All Months</option>`;
  typeFilter.innerHTML = `<option value="">All Types</option>`;

  const monthNames = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December"
  ];

  const months = new Set();
  const types = new Set();

  holidays.forEach(h => {
    const month = new Date(h.date).getMonth();
    months.add(month);
    h.types.forEach(t => types.add(t));
  });

  months.forEach(m => {
    const option = document.createElement("option");
    option.value = m;
    option.textContent = monthNames[m];
    monthFilter.appendChild(option);
  });

  types.forEach(t => {
    const option = document.createElement("option");
    option.value = t;
    option.textContent = t;
    typeFilter.appendChild(option);
  });
}


function displayHolidays(holidays) {
    resultsDiv.innerHTML = ""; 
    const today = new Date();  

    if (!holidays || holidays.length === 0) {
        resultsDiv.textContent = "No holidays found for the selected country and year.";
        return;
    }

    // Total holidays
    const total = document.createElement("p");
    total.textContent = `Total Holidays: ${holidays.length}`;
    total.className = "mb-4 font-semibold text-indigo-600";
    resultsDiv.appendChild(total);

 holidays.forEach(holiday => {
    const card = document.createElement("div");

    const holidayDate = new Date(holiday.date);
    const isUpcoming = holidayDate >= today;

    card.className =
      `mb-4 p-4 border rounded-lg shadow-sm transition 
       ${isUpcoming ? "border-green-500 bg-green-50" : "bg-gray-50"}`;

    const dayOfWeek = holidayDate.toLocaleDateString("en-US", { weekday: "long" });

    card.innerHTML = `
      <p class="font-bold text-lg">${holiday.name}</p>
      <p><b>Date:</b> ${holiday.date} (${dayOfWeek})</p>
      <p><b>Local Name:</b> ${holiday.localName}</p>
      <p><b>Type:</b> ${holiday.types.join(", ")}</p>
    `;

    resultsDiv.appendChild(card);
  });
}
function applyFilters() {
  let filtered = [...allHolidays];

  if (monthFilter.value !== "") {
    filtered = filtered.filter(h =>
      new Date(h.date).getMonth() == monthFilter.value
    );
  }

  if (typeFilter.value !== "") {
    filtered = filtered.filter(h =>
      h.types.includes(typeFilter.value)
    );
  }

  displayHolidays(filtered);
}

monthFilter.addEventListener("change", applyFilters);
typeFilter.addEventListener("change", applyFilters);

function addToHistory(country, year) {
    const key = `${country}-${year}`;
    if (!searchHistory.includes(key)) {
        searchHistory.push(key);
        renderHistory();
    }
}
function renderHistory() {
    historyButtonsDiv.innerHTML = "";
    searchHistory.forEach(item => {
        const [country, year] = item.split("-");
        const button = document.createElement("button");
        button.className = "px-3 py-1 bg-indigo-500 text-white rounded hover:bg-indigo-600 transition text-sm";
        button.textContent = `${country} - ${year}`;

        button.addEventListener("click", () => {
            countryDropdown.value = country;
            yearInput.value = year;
            submitForm({ preventDefault: () => {} });
        });

        historyButtonsDiv.appendChild(button);
    });
}

clearHistoryBtn.addEventListener("click", () => {

  searchHistory = [];
  renderHistory();

  allHolidays = [];

  monthFilter.innerHTML = `<option value="">All Months</option>`;
  typeFilter.innerHTML = `<option value="">All Types</option>`;

  countryDropdown.value = "";
  yearInput.value = "";

  resultsDiv.innerHTML = "";

  showWelcomeScreen();
});
function exportToCSV() {

  if (!allHolidays || allHolidays.length === 0) {
    alert("No holidays available to export.");
    return;
  }

  const headers = ["Name", "Local Name", "Date", "Types"];

  const rows = allHolidays.map(h => [
    h.name,
    h.localName,
    h.date,
    h.types.join(" | ")
  ]);

  let csv = headers.join(",") + "\n";

  rows.forEach(row => {
    csv += row.map(value => `"${value}"`).join(",") + "\n";
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "holidays.csv";

  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

exportBtn.addEventListener("click", exportToCSV);
function showWelcomeScreen() {
  resultsDiv.innerHTML = `
    <div class="flex flex-col items-center justify-center text-center h-full py-20">
      <div class="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center mb-6">
        <span class="text-4xl">🌍</span>
      </div>
      <h2 class="text-2xl font-bold mb-2">Welcome to HolidayFinder</h2>
      <p class="text-gray-500 max-w-sm">
        Select a country and year to explore public holidays around the world.
      </p>
    </div>
  `;
}


document.getElementById("holidayForm").addEventListener("submit", submitForm);
showWelcomeScreen();