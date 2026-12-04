/* =========================================================================
   Views Aggregator — merges window.ViewsStudy and window.ViewsCampus
   Classic <script> IIFE format preserving exact 13-key contract for App.
   ========================================================================= */
window.Views = (function () {
  const S = window.ViewsStudy || {};
  const C = window.ViewsCampus || {};
  return {
    classroom: S.classroom,
    lesson: S.lesson,
    lab: S.lab,
    sim: S.sim,
    quiz: S.quiz,
    search: S.search,
    matchTopic: S.matchTopic,
    groups: C.groups,
    room: C.room,
    profile: C.profile,
    cafe: C.cafe,
    about: C.about,
    notFound: C.notFound
  };
})();
