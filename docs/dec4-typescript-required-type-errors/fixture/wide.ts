declare function label(x: string|number):void;
// @ts-expect-error 合成APIに数値は渡せない
label(3);
