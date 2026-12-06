// Biểu tượng rank = ảnh THẬT từ Minecraft 1.21.1 (assets/minecraft/textures/item): than, đồng, sắt, thạch anh (Silver), vàng, kim cương, netherite.
// Minecraft không có bạc nên Silver dùng thạch anh Nether (màu trắng bạc). Muốn đổi: thay ảnh tương ứng ở đây.
window.RANK_ICON = {
 "coal": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAHlBMVEUAAAA5PkY2NjYyMjIuLi4lJSUmHiQcHB4fFyEQEBX7Xk+fAAAAAXRSTlMAQObYZgAAAF9JREFUeNpjwAbYywsgjBJjd4hAkHBoAZihamISDmakBQmZgoRKXVOVXC1BaoVDXMIiQSIurqFuaROAjNBUt4gIIKMiNS0tIwPI4OxIbcvoBOmf0dE5cwKIwTlzArLVAFPNF7pzfq2nAAAAAElFTkSuQmCC",
 "copper": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAG1BMVEUAAAD7w7b8mYLnfFbBWjacTjGcRSmKQSltNCFALkIDAAAAAXRSTlMAQObYZgAAAF9JREFUeNpjwAHSIBRbmksBmJvsGmIO4jqbhDqbFDAkORu7hhgrmTMkK5u4GCm5RjAkOxkrKbuEAxkhQq4hruUeDMmhKqFAgQYGNlfVENeOBgYGhlRTjw6IuRkN2O0FAIf/FK7CRf/vAAAAAElFTkSuQmCC",
 "iron": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAhElEQVQ4y9WSwQnAIBAEbcpefFmEJViNJdmNYQ82OeVUzCdkYfEgzhhinPtNYowNfQWhpRRpSqkdQbXWrqZkBy0lgJAdxDKYRcJTVxIdgmC8949glIxQzllAFLMpoMSCWL33FtDID7gC8QygwPoWKLFeV0MdOF4lJVhDCHto9hMdQZ/nAqzufev6TWmcAAAAAElFTkSuQmCC",
 "silver": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAHlBMVEUAAAD39fLq5d7l39bd1MbUyrq2pI6zoJGJe3NvXVoXLlaWAAAAAXRSTlMAQObYZgAAAHZJREFUeNpjAAH2cgYIKFKH8NiVJEAMpYYiRQ8wQ6JQOALEEDQtNskoB7KazUpMm8WBDI5wF7NWC6BURbqL29QJQIZ6e0jYtPICBg6htpDMdGMgI1AjNLNVtIGBMzQyLDM1k4GBYWrmtMy0CUAG5wTOCTMZEAAAopcbEHF0A/MAAAAASUVORK5CYII=",
 "gold": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAG1BMVEUAAAD//////eD99V/61krpsRXclhOyZBF1KALSidGuAAAAAXRSTlMAQObYZgAAAFpJREFUeNpjwAHKIRR7uUsBmFtsbGwO4jobGxubNDAUGYOAkgVDibKxsZGSmQdDiZGxknJYGpBhImSalhbiwVBqAqYbGNhDTNNCOxoYGBhKXSM6IOZWNGC3FwCLuxUEBRwUswAAAABJRU5ErkJggg==",
 "diamond": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAIVBMVEUAAAD////V//ah++hK7dks4NggxbUaqqcckZoRcnoUXlN/hNeyAAAAAXRSTlMAQObYZgAAAF1JREFUeNpjwApmzoTQnIJCE8CMiS5GWWABEWNltwVghpCQC4gx0dHFuKwKxHByNm4DM8SMTdpBjEku5eVpXUAGl3taWtkCECM8La0YxGBY4WKcBTaZa9WqBUg2AwByXRcdUQ3W3QAAAABJRU5ErkJggg==",
 "netherite": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAIVBMVEUAAABzcXNaV1pNSU1IRUhMQUM7OTs8MjIxKSonHB0RERGQLp7qAAAAAXRSTlMAQObYZgAAAGNJREFUeNpjwAFmQijOmaENYO4UZ9MIENfFSEnZpIFhUqipsZKSoAfDVCFl40BBjyyG6YVKgiIV7VkM09IE3Ts60oAiaW4dHWVVCxg4ytw7ylctYGBgaE/vWsUAAhxdC7DbCwDOnxpNtnrV5wAAAABJRU5ErkJggg=="
};
window.rankImg = (id, px) => { const i = document.createElement('img'); i.src = window.RANK_ICON[id] || ''; i.alt = id; i.width = i.height = px || 32; i.className = 'rk-ico'; i.draggable = false; return i; };
// Huy hiệu rank kiểu "VIP": biểu tượng Minecraft + tên rank, tô màu theo rank. mini = chỉ biểu tượng (góc avatar / danh sách).
window.RANK_COL = { coal: '#6b7280', copper: '#d9824a', iron: '#c9ced8', silver: '#e6edf7', gold: '#ffd24a', diamond: '#5be3ff', netherite: '#b07cff' };
window.glRankBadge = (id, mini) => {
  if (!window.RANK_ICON || !window.RANK_ICON[id]) return null;
  const b = document.createElement('span'); b.className = 'rk-badge' + (mini ? ' mini' : '') + ' rk-' + id; b.style.setProperty('--rc', window.RANK_COL[id]);
  const nm = typeof tr === 'function' ? tr('rk.n.' + id) : id; b.title = 'Glory ' + nm;
  b.append(window.rankImg(id, mini ? 18 : 20)); if (!mini) { const t = document.createElement('b'); t.textContent = nm; b.append(t); } return b;
};
