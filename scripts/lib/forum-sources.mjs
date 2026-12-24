// Forum and user-discussion boards are not news: the homepage never shows their headlines.
// Aggregators often name the board only at the end of the headline ("… - 股市爆料同學會").
const BOARD = /^(股市爆料同學會|股市同學會|PTT(網頁版)?|批踢踢實業坊|Dcard|Mobile01|Reddit|Stocktwits)$/i;

export function isForumStory({ source, title }) {
  return [source, String(title || "").split(/[-–—|｜]/).at(-1)].some((label) => BOARD.test(String(label || "").trim()));
}
