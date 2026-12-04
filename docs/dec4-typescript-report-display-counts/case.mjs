export function preview(rows, limit, total) {
 if(!Number.isSafeInteger(limit)||limit<0) throw new TypeError('Invalid preview limit');
 if(total!==undefined&&(!Number.isSafeInteger(total)||total<rows.length)) return {status:'INVALID_TOTAL'};
 const displayed=rows.slice(0,limit);
 if(total===undefined) return {status:'TOTAL_UNCONFIRMED',displayed,displayedCount:displayed.length};
 return {status:'TOTAL_RECORDED',displayed,displayedCount:displayed.length,total,omitted:total-displayed.length};
}
