/** "las 16:00", pero "la 01:00": la una es la única hora en singular. */
export const theHour = (time) => `${time === "01:00" ? "la" : "las"} ${time}`;
