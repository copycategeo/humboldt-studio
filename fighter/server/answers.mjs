import '../data/countries.js';
const {duelCountries,quizSeconds,shuffledQuiz}=globalThis.GEO_QUIZ;
export {quizSeconds,shuffledQuiz};
export default duelCountries.map(row=>row[1].split('/'));
