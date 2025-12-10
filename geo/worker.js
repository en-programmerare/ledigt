import ICAL from "https://unpkg.com/ical.js/dist/ical.min.js";
const CALENDAR_URL = "https://cloud.timeedit.net/uu/web/wr_staff/ri600Q5XY62ZW9Q515806566y8ZW606X15W0995Q493YYX4X5555XX563456W976XYX53557X50W0475Y2551X5521W56X5YX49637011X5XY606W97505X1656657WW646X05W2195549YYYX4X5555X56Y33XYX07YX45075X7561X215W515015W611X555W0515X15066WXW35965X7X96566X85Y15550559Y511X660X333W056YXY5556375Y5X16W45905X46Y6n11XXY056ZWW699X655Q3Z009t64k918632n193d4Z6olF74j31k8457E1o0mQ528tjQB751nF2280945C86916C31.ics";

const rooms = [
    "GM128", //Hambergsalen
    "GM118", "GM116", "GK116",
    "FM114", "DM134", "DM128", "DM122", "CM122A", "CM122B", "CM122C", "CM122D",
    "DM226", "DM235", "EL221", "FM217", "GM216", "GM218"
    //"Grupprum 1", "Grupprum 2"
];
let schedule = [];
let scheduleExists = false;

onmessage = async (message) => {

    if (message.data[0] === "fetch") {
        console.log("Webworker > fetch");

        try {
            const result = await fetch(CALENDAR_URL);
            console.log("Data hämtad från Timeedit...");

            if (!result.ok) {
                this.postMessage("error");
                return;
            }

            const icalText = await result.text();

            console.log(ICAL.parse(icalText));

            const calendar = new ICAL.Component(ICAL.parse(icalText));
            const events = calendar.getAllSubcomponents("vevent").map(eventComponent => new ICAL.Event(eventComponent));
            console.log("Data processad av ICAL...");
            schedule = events;
            scheduleExists = true;
            postMessage("fetch"); 
        }
        catch (err) {
            postMessage("error");
            return;
        } 
    }

    /*
    FIND kräver följande parametrar:
    "find"
    startTime {string} Starttid på format "hh:mm"
    endTime {string} Sluttid på format "hh:mm"
    */
    if (message.data[0] === "find") {
        console.log("Webworker > find");

        if (!scheduleExists) {
            postMessage("nofetch");
            return;
        }

        try {
            let startTimeString = message.data[1];
            let endTimeString = message.data[2];
            let startTime = parseTime(startTimeString);
            let endTime = parseTime(endTimeString);

            if (startTime.compare(endTime) > 0) {
                postMessage("wrongtimes")
                return;
            }


            let jsNow = new Date();
            let timezoneOffset = jsNow.getTimezoneOffset() / 60;

            let freeMap = {};
            for (let room of rooms) {
                freeMap[room] = true;
            }

            for (let event of schedule) {
                let eventStart = event.startDate.clone().adjust(0, -timezoneOffset, 0, 0);
                let eventEnd = event.endDate.clone().adjust(0, -timezoneOffset, 0, 0);
                let outsideInterval = 
                    eventEnd.compare(startTime) < 0 || eventStart.compare(endTime) > 0;

                if (outsideInterval)
                    continue;

                for (let room of getRoomNumbers(event.location)) {
                    if (freeMap[room] !== undefined) {
                        freeMap[room] = false; 
                    }
                }

            }
            postMessage(["found", freeMap]);
        }
        catch (err) {
            console.log(err);
            postMessage("error");
        }
    }


    if (message.data[0] === "test") {
        postMessage(["found", {
            "GL332": true
            }
        ]);
    }
}

/**
 * 
 * @param {string} dateString Sträng på formatet "hh:mm"
 * @returns {ICAL.Time} Tid i form av ICAL-datum.
 */
function parseTime(dateString) {
    let jsDate = new Date();
    let year = jsDate.getFullYear();
    let month = jsDate.getMonth() + 1;
    let day = jsDate.getDate();      

    let startHour = Number(dateString.split(":")[0]);
    let startMinute = Number(dateString.split(":")[1]);

    const startDate = new ICAL.Time({
        year: year,
        month: month,
        day: day,
        hour: startHour,
        minute: startMinute
    });
    return startDate;
}

/**
 * @param {string} locationText
 * @returns {string[]}
 */
function getRoomNumbers(locationText) {
    let matches = Array.from(locationText.matchAll(/(?:Geo\/)([a-zA-Z]{2}\d{3}[a-zA-Z]*)/gm));
    return matches.map(groups => groups[1].toUpperCase());
}

/*
ANMÄRKNING
Schemat hämtar alla händelser i följande salar (utifall att man vill lägga till någon sal):
Hamberg
gm118, gm116, gk116, grupprum 1, grupprum 2, 
fm114, dm134, dm128, dm122, cm122a, cm122b, cm122c, cm122d, 
dm226, dm235, el221, fm217, gm216, gm218
*/


/*
ANMÄRKNING 2:
Redigera schemat från denna länk
https://cloud.timeedit.net/uu/web/wr_staff/ri1k18o0knkZ4BQ32QQ8Z02otD1Cn2A335Cj89md0k33B263BBDt63X7w6527DY54FZ2Cw9Y909X10ZE50Wy99QYQ856B66X5010Y04449675085X2660W535550XYXX5Y557X5661WWY1556935X5XXWXX6Y665W5755YW07X9Y952X429554W01XX5145576665301Y14419555175X1662X575X61X0X55Y0W7XW6Y1WW4056Y0355555X55Y35XYX076X55975X3X61W315WY05015W611X55556X19636000X5XY616W96515X0656653WW636X15W8695549YYYX3X5555X7660147Q955XY7.phtml
*/
