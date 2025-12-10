const TEST = false;
let worker = new Worker("geo/worker.js", {type: "module"});
let schedule = [];
let firstLoad = true;

const names = {
    "GM128": "Hambergsalen",
    "GM118": "Norrland I",
    "GM116": "Norrland II",
    "GK116": "Närke",
    "FM114": "Halland",
    "DM134": "Micro",
    "DM128": "Pegeln",
    "DM122": "Stora stöten",
    "CM122A": "Fagerviken",
    "CM122B": "Fågelsundet",
    "CM122C": "Gudinge",
    "CM122D": "Blekinge",
    "DM226": "Båthsalen",
    "DM235": "Småland",
    "EL221": "Stuffen",
    "FM217": "Uppland",
    "GM216": "Skåne",
    "GM218": "Dalarna",
};
const nicknames = {
    "GM128": "Hamberg",
    "Grupprum 1": "G1",
    "Grupprum 2": "G2"
}
setStandardTimes();

id("starttid").addEventListener("change", findFreeRooms);
id("sluttid").addEventListener("change", findFreeRooms);
id("close").addEventListener("click", closeDialog);

worker.onmessage = (message) => {
    console.log("Resultat", message.data);
    if (message.data === "error") {
        error();
        return;
    }
    if (message.data === "wrongtimes") {
        id("skummaTider").style.display = "inline";
        id("laddar").style.display = "none";
        return;
    }
    if (message.data === "fetch") {
        findFreeRooms();
    }
    if (Array.isArray(message.data)) {
        if (message.data[0] === "found") {
            present(message.data[1]);
        }
    }
};

function findFreeRooms() {
    id("fel").style.display = "none";
    id("skummaTider").style.display = "none";
    id("upptaget").style.display = "none";
    const start = id("starttid").value;
    const end = id("sluttid").value;
    worker.postMessage(["find", start, end]);
}



worker.onerror = (err) => console.log(err);

id("laddar").style.display = "block";



if (TEST)
    worker.postMessage(["test"]);
else
    worker.postMessage(["fetch"]);


function error() {
    document.querySelector("#fel").style.display = "block";
    document.querySelector("#laddar").style.display = "none";
    id("upptaget").style.display = "none";
}

function id(id) {
    return document.getElementById(id);
}

/**
 * @param {number[]} result 
 */
function present(freeMap) {
    id("resultat").replaceChildren();

    let i = 0;
    for (let room in freeMap) {
        if (!freeMap[room])
            continue; //rummet är ej ledigt.
        let li = document.createElement("div");
        li.classList.add("room");
        if (firstLoad) {
            li.classList.add("animated");
            li.style.animationDelay = String(i * 10) + "ms";
        }

        li.innerHTML = nicknames[room] ?? room;
        li.onclick = () => infoOfRoom(room);
        id("resultat").appendChild(li);
        i++;
    }
    id("laddar").style.display = "none";
    firstLoad = false;

    if (i == 0) { //inga rum lediga
        id("upptaget").style.display = "block";
        firstLoad = true; //spela animationen om du hittar lediga rum
    }
}

function setStandardTimes() {
    let now = new Date();
    let hourString = now.toTimeString().match(/\d\d/);
    id("starttid").value = hourString + ":15";
    let hour = Number(hourString);
    if (hour < 12)
        id("sluttid").value = "12:00";
    else if (hour < 13)
        id("sluttid").value = "13:14";
    else if (hour < 15)
        id("sluttid").value = "15:00";
    else if (hour < 22)
        id("sluttid").value = "22:00";
    else
        id("sluttid").value = "23:59";
}

function infoOfRoom(number) {
    let title = String(number);
    if (names[number] !== undefined)
        title = names[number] + ", " + title;
    id("detailedRoomName").innerHTML = title;
    id("mazemapIframe").src = "https://use.mazemap.com/embed.html?v=1&campusid=49&view=2d&campuses=uu&sharepoitype=identifier&sharepoi=Geocentrum-" + number;
    id("roomInfoDialog").open = true;
    //https://use.mazemap.com/embed.html#v=1&amp;config=uu&amp;campusid=49&amp;zlevel=1&amp;center=17.647753,59.837790&amp;zoom=18.3&amp;sharepoitype=poi&amp;sharepoi=389924&amp;utm_medium=iframe
}
function closeDialog() {
    id("roomInfoDialog").open = false;
}
