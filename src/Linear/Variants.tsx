import * as React from "react";

import { InputRefFunc } from "../SelectionHandler";
import { variantInserted, variantRemoved, variantRemovedStrike } from "../style";
import { DisplayedVariant } from "../variants";
import { FindXAndWidthType } from "./SeqBlock";

export const Variants = (props: {
  boxHeight: number;
  boxYDiff: number;
  findXAndWidth: FindXAndWidthType;
  firstBase: number;
  inputRef: InputRefFunc;
  lastBase: number;
  listenerOnly: boolean;
  strikeYs: number[];
  variants: DisplayedVariant[];
}) => {
  const { boxHeight, boxYDiff, findXAndWidth, firstBase, inputRef, lastBase, listenerOnly, strikeYs } = props;
  const withinBlock = (index: number) => Math.min(Math.max(index, firstBase), lastBase);
  const xAndWidth = (start: number, end: number) => findXAndWidth(withinBlock(start), withinBlock(end));

  if (listenerOnly) {
    return (
      <g className="la-vz-variants-listener">
        {props.variants.map(v => {
          const edit = xAndWidth(v.start, v.end);
          return (
            <rect
              key={v.id}
              ref={inputRef(v.id, {
                end: v.end,
                name: v.name,
                ref: v.id,
                start: v.start,
                type: "VARIANT",
                viewer: "LINEAR",
              })}
              className="la-vz-variant"
              cursor="pointer"
              fill="transparent"
              height={boxHeight}
              id={v.id}
              width={edit.width}
              x={edit.x}
              y={boxYDiff}
            >
              <title>{v.name}</title>
            </rect>
          );
        })}
      </g>
    );
  }

  return (
    <g className="la-vz-variants">
      {props.variants.map(v => {
        const removed = xAndWidth(v.start, v.insertionStart);
        const inserted = xAndWidth(v.insertionStart, v.end);

        return (
          <g key={v.id}>
            <rect
              className="la-vz-variant-removed"
              height={boxHeight}
              style={variantRemoved}
              width={removed.width}
              x={removed.x}
              y={boxYDiff}
            />
            {removed.width > 0 &&
              strikeYs.map(y => (
                <path
                  key={y}
                  className="la-vz-variant-strike"
                  d={`M ${removed.x} ${y} h ${removed.width}`}
                  style={variantRemovedStrike}
                />
              ))}
            <rect
              className="la-vz-variant-inserted"
              height={boxHeight}
              style={variantInserted}
              width={inserted.width}
              x={inserted.x}
              y={boxYDiff}
            />
          </g>
        );
      })}
    </g>
  );
};
