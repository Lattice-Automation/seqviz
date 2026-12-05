import * as React from "react";

import { InputRefFunc } from "../SelectionHandler";
import { variantInserted, variantRemoved } from "../style";
import { DisplayedVariant } from "../variants";
import { GenArcFunc } from "./Circular";

export const Variants = (props: {
  genArc: GenArcFunc;
  getRotation: (index: number) => string;
  inputRef: InputRefFunc;
  lineHeight: number;
  radius: number;
  seqLength: number;
  variants: DisplayedVariant[];
}) => {
  const { genArc, getRotation, inputRef, lineHeight, radius, seqLength } = props;
  const arc = (v: DisplayedVariant, className: string, start: number, end: number, style: React.CSSProperties) =>
    end > start && (
      <path
        ref={inputRef(v.id, {
          end: v.end,
          name: v.name,
          ref: v.id,
          start: v.start,
          type: "VARIANT",
          viewer: "CIRCULAR",
        })}
        className={className}
        cursor="pointer"
        d={genArc({
          innerRadius: radius - lineHeight / 2,
          largeArc: end - start > seqLength / 2,
          length: end - start,
          outerRadius: radius + lineHeight / 2,
          sweepFWD: true,
        })}
        id={v.id}
        style={style}
        transform={getRotation(start)}
      />
    );

  return (
    <g className="la-vz-circular-variants">
      {props.variants.map(v => (
        <g key={v.id}>
          <title>{v.name}</title>
          {arc(v, "la-vz-variant-removed", v.start, v.insertionStart, variantRemoved)}
          {arc(v, "la-vz-variant-inserted", v.insertionStart, v.end, variantInserted)}
        </g>
      ))}
    </g>
  );
};
