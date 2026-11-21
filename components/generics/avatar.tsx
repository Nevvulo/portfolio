import Image, { type ImageProps } from "next/image";
import type React from "react";
import { BRAND_AVATAR } from "@/lib/brand";
import COLORS from "../../constants/colors";

interface AvatarProps extends Omit<ImageProps, "src" | "alt"> {
  border?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({ border, ...props }) => {
  return (
    <Image
      {...props}
      src={BRAND_AVATAR}
      alt="Nevulo"
      priority={true}
      style={{
        border: border ? `1px solid ${COLORS.PURPLE}` : undefined,
        borderRadius: "32px",
        ...props.style,
      }}
    />
  );
};
