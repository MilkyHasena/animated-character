// The fox's drawings, one component per moving layer, on a canvas of 1263 x 1246 (the size of the original picture).
// Soft shading comes from painting the same shape several times: a base colour, then see-through gradients over it.
import React from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { makeLayer } from './art';

export const FOX_W = 1263;
export const FOX_H = 1246;
const Layer = makeLayer(FOX_W, FOX_H);

type Stops = [offset: number, color: string, opacity?: number][];
const stops = (s: Stops) => s.map(([o, color, opacity = 1]) => <Stop key={o} offset={o} stopColor={color} stopOpacity={opacity} />);
/** Straight gradient from (x1, y1) to (x2, y2). */
const line = (id: string, [x1, y1, x2, y2]: number[], s: Stops) => (
  <LinearGradient key={id} id={id} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits="userSpaceOnUse">{stops(s)}</LinearGradient>
);
/** Soft oval spot of one colour, fading to nothing at its edge. */
const spot = (id: string, [x, y, rx, ry, turn = 0]: number[], color: string, opacity: number) => (
  <RadialGradient key={id} id={id} cx={0} cy={0} r={1} gradientUnits="userSpaceOnUse" gradientTransform={`translate(${x} ${y}) rotate(${turn}) scale(${rx} ${ry})`}>
    {stops([[0, color, opacity], [0.5, color, opacity * 0.6], [1, color, 0]])}
  </RadialGradient>
);
/** One shape painted with each gradient in turn, then outlined. */
const Paint = ({ d, with: ids, edge, w = 3 }: { d: string; with: string[]; edge?: string; w?: number }) => (
  <>
    {ids.map(id => <Path key={id} d={d} fill={`url(#${id})`} />)}
    {edge && <Path d={d} fill="none" stroke={edge} strokeWidth={w} strokeLinejoin="round" />}
  </>
);

const EDGE = '#d9480c', FUR_EDGE = '#c98f84', DARK_EDGE = '#24120d';

export const Shadow = () => (
  <Layer box={[290, 1150, 580, 76]}>
    <Defs>{spot('fxShadow', [580, 1188, 285, 34], '#3a1a08', 0.3)}</Defs>
    <Ellipse cx={580} cy={1188} rx={285} ry={34} fill="url(#fxShadow)" />
  </Layer>
);

// ---------- tail ----------
export const TailBall = () => {
  const d = 'M735 965 C770 990 815 1000 858 1000 C875 1000 890 997 907 993 L888 990 C935 982 985 958 1015 920 L1003 925 C1075 868 1112 780 1106 700 C1100 620 1050 570 980 560 C900 560 820 610 783 663 C740 720 715 850 735 965Z';
  return (
    <Layer box={[705, 545, 412, 465]}>
      <Defs>
        {line('fxTail', [850, 590, 905, 1000], [[0, '#ffae2b'], [0.32, '#ff8a17'], [0.58, '#fb5a0b'], [0.8, '#dc3205'], [1, '#c92412']])}
        {spot('fxTailDeep', [735, 930, 210, 150, -15], '#7d0700', 0.85)}
        {spot('fxTailSide', [1080, 830, 90, 190, 25], '#c42a06', 0.6)}
        {spot('fxTailGlow', [905, 670, 130, 100, -30], '#ffb733', 0.7)}
        {spot('fxTailTop', [850, 612, 95, 24, -36], '#ffe08a', 1)}
        <RadialGradient id="fxTailRim" cx={890} cy={735} r={268} gradientUnits="userSpaceOnUse">{stops([[0, '#ff9a84', 0], [0.86, '#ff9a84', 0], [0.95, '#ff9a84', 0.4], [1, '#ffb09c', 0.75]])}</RadialGradient>
      </Defs>
      <Paint d={d} with={['fxTail', 'fxTailDeep', 'fxTailSide', 'fxTailGlow', 'fxTailTop', 'fxTailRim']} edge={EDGE} />
    </Layer>
  );
};
export const TailTip = () => {
  const d = 'M1051 464 C1040 492 1018 520 990 535 C960 552 930 565 900 580 L914 578 C904 590 894 602 885 613 L925 601 C917 616 910 630 904 644 L969 623 C950 655 943 685 940 712 C970 697 1002 684 1035 673 C1034 712 1031 750 1025 785 C1042 772 1058 757 1074 741 L1071 771 C1082 760 1091 747 1098 733 C1098 765 1090 790 1080 808 C1100 780 1112 740 1110 673 L1103 685 C1108 640 1106 590 1096 555 C1092 535 1085 515 1078 501 L1074 517 C1070 500 1062 480 1051 464Z';
  return (
    <Layer box={[875, 456, 244, 360]}>
      <Defs>
        {line('fxTip', [920, 600, 1100, 660], [[0, '#7a5443'], [0.35, '#54372b'], [0.7, '#352019'], [1, '#24130f']])}
        {spot('fxTipLight', [985, 560, 130, 34, -28], '#a98469', 0.6)}
      </Defs>
      <Paint d={d} with={['fxTip', 'fxTipLight']} />
      <Path d="M900 580 C930 565 960 552 990 535 C1018 520 1040 492 1051 464 C1062 480 1070 500 1074 517 L1078 501 C1085 515 1092 535 1096 555 C1106 590 1108 640 1103 685 L1110 673 C1112 740 1100 780 1080 808" stroke="#3a221a" strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      <Path d="M1040 505 C1022 545 1000 580 985 612 M1052 500 C1042 545 1028 585 1014 625 M962 570 C948 584 936 596 928 606" stroke="#a98469" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.35} />
    </Layer>
  );
};

// ---------- legs (the thighs reach up behind the body, whose lower part fades into them) ----------
const orangeLeg = (id: string, x1: number, x2: number) => line(id, [x1, 0, x2, 0], [[0, '#ffa01f'], [0.35, '#ff8214'], [0.7, '#f9560a'], [1, '#c92a04']]);
export const LegL = () => {
  const dark = 'M425 1025 C432 1044 440 1056 440 1072 C440 1090 428 1112 408 1112 C378 1112 348 1132 349 1162 C350 1176 358 1181 370 1178 C378 1184 392 1184 402 1182 C416 1187 436 1183 452 1177 C474 1170 486 1162 497 1141 C510 1115 527 1085 526 1062 C525 1050 519 1042 519 1025Z';
  const orange = 'M440 790 C425 815 404 845 398 868 C389 895 386 925 391 958 C395 990 410 1020 428 1040 L437 1042 L447 1041 L456 1053 L453 1039 L475 1055 L466 1038 L490 1051 L499 1049 L507 1059 L503 1046 L525 1062 C518 1040 516 1010 528 982 C534 968 540 960 546 951 L575 900 V790Z';
  return (
    <Layer box={[340, 785, 240, 406]}>
      <Defs>
        {line('fxFootL', [380, 1040, 480, 1185], [[0, '#6b4333'], [0.5, '#54301f'], [1, '#331a12']])}
        {spot('fxToeL1', [374, 1136, 26, 18, -30], '#a07560', 0.75)}
        {spot('fxToeL2', [400, 1146, 22, 24, -20], '#96705a', 0.65)}
        {spot('fxToeL3', [438, 1146, 30, 24, -10], '#8d6450', 0.6)}
        {spot('fxFootLShade', [520, 1100, 50, 110, 15], '#1d0d08', 0.75)}
        {orangeLeg('fxThighL', 392, 545)}
        {spot('fxThighLLow', [470, 1050, 110, 70], '#d63604', 0.75)}
        {spot('fxThighLIn', [560, 955, 80, 100], '#8f0d00', 0.8)}
        {spot('fxThighLEdge', [396, 925, 15, 95, -2], '#ffdc80', 0.95)}
      </Defs>
      <Paint d={dark} with={['fxFootL', 'fxFootLShade', 'fxToeL1', 'fxToeL2', 'fxToeL3']} edge={DARK_EDGE} />
      <Path d="M371 1177 C364 1150 384 1126 414 1119 M403 1181 C396 1152 414 1130 446 1122" stroke="#1f0e09" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Paint d={orange} with={['fxThighL', 'fxThighLLow', 'fxThighLIn', 'fxThighLEdge']} />
      <Path d="M398 868 C389 895 386 925 391 958 C395 990 410 1020 428 1040 M525 1062 C518 1040 516 1010 528 982 C534 968 540 960 546 951" stroke={EDGE} strokeWidth={3} fill="none" />
    </Layer>
  );
};
export const LegR = () => {
  const dark = 'M640 1030 C648 1052 650 1080 663 1106 C672 1124 674 1140 674 1156 C678 1174 694 1187 714 1190 C726 1197 744 1198 755 1194 C768 1199 784 1196 793 1189 C806 1190 814 1180 815 1164 C814 1142 798 1122 773 1117 C754 1090 740 1056 734 1015Z';
  const orange = 'M560 790 V900 L563 956 C584 984 606 1012 632 1038 C640 1046 645 1054 648 1065 L655 1057 L667 1065 L673 1053 L679 1061 L698 1045 L700 1055 L711 1035 L717 1045 L726 1029 L732 1037 L734 1016 C733 990 741 970 740 940 C738 915 730 890 718 866 L690 790Z';
  return (
    <Layer box={[552, 785, 272, 420]}>
      <Defs>
        {line('fxFootR', [665, 1040, 770, 1200], [[0, '#4a2a1c'], [0.45, '#6b4333'], [1, '#331a12']])}
        {spot('fxToeR1', [734, 1142, 24, 26], '#a07560', 0.7)}
        {spot('fxToeR2', [776, 1140, 20, 26], '#96705a', 0.6)}
        {spot('fxToeR3', [800, 1142, 13, 24, -15], '#8d6450', 0.6)}
        {spot('fxToeR4', [698, 1146, 18, 26], '#7a5140', 0.6)}
        {spot('fxFootRShade', [760, 1060, 40, 90, -20], '#1d0d08', 0.6)}
        {orangeLeg('fxThighR', 480, 760)}
        {spot('fxThighRGlow', [645, 910, 85, 110], '#ffa224', 0.8)}
        {spot('fxThighRLow', [665, 1055, 120, 75], '#cf2f03', 0.7)}
        {spot('fxThighRIn', [556, 950, 60, 105, -32], '#c72803', 0.55)}
        {spot('fxThighREdge', [738, 960, 40, 110], '#c92a04', 0.65)}
      </Defs>
      <Paint d={dark} with={['fxFootR', 'fxFootRShade', 'fxToeR1', 'fxToeR2', 'fxToeR3', 'fxToeR4']} edge={DARK_EDGE} />
      <Path d="M714 1188 C707 1176 710 1160 717 1153 M755 1192 C764 1168 758 1146 744 1134 M793 1187 C801 1160 787 1138 773 1130" stroke="#1f0e09" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Paint d={orange} with={['fxThighR', 'fxThighRGlow', 'fxThighRLow', 'fxThighRIn', 'fxThighREdge']} />
      <Path d="M563 956 C584 984 606 1012 632 1038 C640 1046 645 1054 648 1065 M734 1016 C733 990 741 970 740 940 C738 915 730 890 718 866" stroke={EDGE} strokeWidth={3} fill="none" />
    </Layer>
  );
};

// ---------- body ----------
export const Torso = () => {
  const body = 'M455 545 L418 572 L428 572 C422 590 426 620 430 660 C430 720 424 760 414 800 C408 826 402 848 397 872 L392 930 H740 L722 876 C700 830 678 790 673 740 C671 700 676 670 690 640 L712 604 L695 593 L706 589 L677 575 L688 570 L650 545Z';
  const belly = 'M462 640 C460 670 452 700 444 728 L452 716 C445 736 440 756 438 782 L446 770 C436 798 434 820 438 843 L446 826 C442 862 450 892 474 918 L468 902 C488 932 516 946 545 952 L566 956 C590 930 600 908 607 882 L609 887 C614 870 617 852 617 832 L621 838 C624 818 622 800 617 782 L625 793 C623 768 619 748 610 728 L618 738 C616 712 610 690 602 650Z';
  const chest = 'M455 552 C440 572 430 594 428 613 L453 606 C435 630 436 654 449 671 L462 651 C462 676 475 696 490 706 L487 682 C498 704 510 720 521 735 C530 716 542 706 560 692 C582 680 596 664 600 638 L599 667 C626 650 632 626 629 606 L643 617 C646 595 640 574 630 552Z';
  return (
    <Layer box={[386, 540, 360, 422]}>
      <Defs>
        {line('fxBody', [0, 850, 0, 925], [[0, '#fb6a0e'], [1, '#fb6a0e', 0]])}
        {spot('fxBodyL', [418, 770, 70, 170, 8], '#ff9d22', 0.95)}
        {spot('fxBodyR', [688, 720, 62, 180, -4], '#cc2c03', 0.95)}
        {spot('fxBodyMid', [636, 800, 26, 150], '#ff8a1c', 0.7)}
        {spot('fxBodyEdge', [421, 790, 13, 110, 9], '#ffdc80', 0.95)}
        {spot('fxBodyBelly', [448, 700, 22, 60, 4], '#e8500a', 0.6)}
        {spot('fxBodyTop', [650, 590, 90, 60], '#c92802', 0.9)}
        {line('fxBelly', [500, 660, 560, 955], [[0, '#fffdf4'], [0.5, '#fbeee4'], [0.8, '#efd3ca'], [1, '#dba89f']])}
        {spot('fxBellyR', [625, 800, 60, 170], '#dcb0a4', 0.75)}
        {spot('fxBellyTop', [530, 700, 110, 55], '#d9a99d', 0.75)}
        {line('fxChest', [510, 560, 530, 735], [[0, '#c99b92'], [0.2, '#ecd5cd'], [0.45, '#fffaf2'], [0.75, '#fbeee7'], [1, '#dcaea5']])}
        {spot('fxChestR', [640, 620, 70, 90], '#d9aca2', 0.7)}
      </Defs>
      <Paint d={body} with={['fxBody', 'fxBodyL', 'fxBodyR', 'fxBodyMid', 'fxBodyBelly', 'fxBodyEdge', 'fxBodyTop']} />
      <Path d="M430 660 C430 720 424 760 414 800 C408 826 402 848 397 872 M722 876 C700 830 678 790 673 740 C671 700 676 670 690 640" stroke={EDGE} strokeWidth={3} fill="none" />
      <Paint d={belly} with={['fxBelly', 'fxBellyR', 'fxBellyTop']} />
      <Path d="M463 690 C458 730 452 760 451 800 M478 880 C500 912 530 932 556 942 M596 800 C596 840 590 875 576 905" stroke="#d9aca2" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.35} />
      <Paint d={chest} with={['fxChest', 'fxChestR']} edge={FUR_EDGE} w={2} />
      <Path d="M470 612 C462 630 460 642 462 651 M500 640 C498 660 502 676 512 694 M560 640 C556 664 545 684 530 702 M600 604 C606 620 604 632 600 640" stroke="#d3a399" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.45} />
    </Layer>
  );
};

// ---------- arms ----------
// The arm on the viewer's right stays on the hip.
export const ArmR = () => {
  const arm = 'M648 584 C690 586 735 616 782 662 C800 683 808 705 804 726 C800 746 790 760 777 773 C764 785 750 794 735 803 C750 806 755 822 752 836 C748 856 730 868 712 867 C690 865 672 845 666 815 C662 790 672 772 690 752 L714 722 C690 706 666 690 652 672 C634 648 630 612 648 584Z';
  const glove = 'M714 722 L724 727 L737 724 L735 749 L762 741 L761 762 L779 754 L777 773 C764 785 750 794 735 803 C750 806 755 822 752 836 C748 856 730 868 712 867 C690 865 672 845 666 815 C662 790 672 772 690 752Z';
  return (
    <Layer box={[628, 576, 184, 298]}>
      <Defs>
        {line('fxArmR', [650, 700, 730, 600], [[0, '#e63f04'], [0.35, '#fb640c'], [0.75, '#ff8a18'], [1, '#ff7411']])}
        {spot('fxArmRTop', [650, 600, 60, 50], '#d63503', 0.9)}
        {spot('fxArmRElbow', [800, 730, 40, 60], '#e84504', 0.8)}
        {spot('fxArmRGlow', [742, 722, 38, 24, 20], '#ffa02a', 0.8)}
        {line('fxGloveR', [690, 740, 730, 865], [[0, '#7a5040'], [0.4, '#57321f'], [1, '#2a140e']])}
        {spot('fxGloveRLight', [694, 800, 26, 58, 14], '#8d6450', 0.6)}
        {spot('fxGloveRShade', [775, 780, 60, 40, -30], '#1d0d08', 0.7)}
      </Defs>
      {/* no outline across the shoulder, so the arm melts into the body */}
      <Paint d={arm} with={['fxArmR', 'fxArmRTop', 'fxArmRElbow', 'fxArmRGlow']} />
      <Path d="M713 606.5 C735.5 620 758.5 639 782 662 C800 683 808 705 804 726 C800 746 790 760 777 773 M714 722 C690 706 666 690 652 672" stroke={EDGE} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Paint d={glove} with={['fxGloveR', 'fxGloveRShade', 'fxGloveRLight']} />
      <Path d="M777 773 C764 785 750 794 735 803 C750 806 755 822 752 836 C748 856 730 868 712 867 C690 865 672 845 666 815 C662 790 672 772 690 752 L714 722" stroke={DARK_EDGE} strokeWidth={2.5} fill="none" />
      <Path d="M735 803 C722 806 717 816 722 828 C728 818 740 818 742 830 C744 842 738 850 730 854" stroke="#1d0d08" strokeWidth={4.5} fill="none" strokeLinecap="round" />
    </Layer>
  );
};
// The waving arm: upper arm, forearm (turns at the elbow), and the hand as a fist on the hip or an open paw.
// Both halves are the same plain orange around the joint, so the arm bends without a visible seam.
const elbow = (id: string) => (
  <RadialGradient id={id} cx={356} cy={697} r={62} gradientUnits="userSpaceOnUse">{stops([[0, '#ff8114'], [0.62, '#ff8114'], [1, '#ff8114', 0]])}</RadialGradient>
);
export const ArmLUpper = () => (
  <Layer box={[310, 560, 180, 184]}>
    <Defs>
      {line('fxArmL', [372, 625, 425, 680], [[0, '#ffa526'], [0.35, '#ff8515'], [0.7, '#fa5a0a'], [1, '#c92a03']])}
      {spot('fxArmLEdge', [384, 624, 58, 12, -46], '#ffe08a', 0.9)}
      {elbow('fxArmLElbow')}
    </Defs>
    <Paint d="M413 583 A38 38 0 0 1 467 637 L383 724 A38 38 0 0 1 329 670Z" with={['fxArmL', 'fxArmLEdge', 'fxArmLElbow']} edge={EDGE} />
  </Layer>
);
export const ForearmL = () => (
  <Layer box={[312, 652, 118, 154]}>
    <Defs>
      {line('fxForeL', [325, 725, 400, 680], [[0, '#ff9f24'], [0.5, '#ff7a12'], [1, '#f1520a']])}
      {elbow('fxForeLElbow')}
      {line('fxWristL', [345, 770, 418, 750], [[0, '#54301f'], [0.5, '#6b4333'], [1, '#331a12']])}
    </Defs>
    <Path d="M320 706 C322 724 330 742 350 772 L374 798 H412 C417 782 421 768 421 752 C415 735 406 715 393 692 A36 36 0 1 0 321 706Z" fill="url(#fxWristL)" />
    <Path d="M336 750 C340 757 345 765 350 772 L372 796 M412 797 C417 782 421 768 421 752 C416 737 410 722 402 708" stroke={DARK_EDGE} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    <Paint d="M318 697 C319 716 326 734 336 750 L338 738 L351 751 L349 718 L359 726 L377 727 L374 705 L386 713 L402 708 L393 690 A36.5 36.5 0 1 0 319.5 697Z" with={['fxForeL', 'fxForeLElbow']} />
    <Path d="M318 700 C319 717 326 734 336 750 M397 696 L402 708" stroke={EDGE} strokeWidth={3} fill="none" strokeLinecap="round" />
  </Layer>
);
export const HandHip = () => (
  <Layer box={[342, 784, 82, 84]}>
    <Defs>{line('fxFist', [355, 800, 410, 855], [[0, '#7a5040'], [0.45, '#4d2b1c'], [1, '#24110c']])}</Defs>
    <Path d="M374 794 C355 800 346 820 350 836 C354 856 376 865 398 859 C410 845 416 820 414 788Z" fill="url(#fxFist)" stroke={DARK_EDGE} strokeWidth={2.5} />
    <Path d="M374 797 C380 806 374 816 368 822 C362 830 363 842 368 850" stroke="#1d0d08" strokeWidth={4} fill="none" strokeLinecap="round" />
  </Layer>
);
// Drawn upright around the wrist at (0, 0), then placed at the end of the forearm and turned to continue it.
export const HandWave = () => {
  const toes = [[-34, -68, -22], [-12, -85, -7], [13, -85, 7], [35, -67, 22]];
  return (
    <Layer box={[322, 730, 175, 185]}>
      <Defs>
        {spot('fxPad', [-6, -8, 26, 24], '#f5b6a4', 0.9)}
        {line('fxPaw', [-40, -60, 40, 0], [[0, '#7a5040'], [0.5, '#57321f'], [1, '#331a12']])}
      </Defs>
      <G transform="translate(393 790) rotate(157) scale(1.12)">
        {[true, false].map(under => (
          <G key={String(under)} fill={under ? DARK_EDGE : 'url(#fxPaw)'} stroke={under ? DARK_EDGE : 'none'} strokeWidth={5}>
            {toes.map(([x, y, turn]) => <Ellipse key={x} cx={0} cy={0} rx={15.5} ry={22} transform={`translate(${x} ${y}) rotate(${turn})`} />)}
            <Path d="M-23 8 C-30 -6 -46 -18 -46 -42 C-46 -66 -24 -78 0 -78 C24 -78 46 -66 46 -42 C46 -18 30 -6 23 8Z" />
          </G>
        ))}
        <Path d="M0 -50 C10 -50 14 -42 21 -35 C29 -27 26 -13 13 -14 C7 -15 5 -17 0 -17 C-5 -17 -7 -15 -13 -14 C-26 -13 -29 -27 -21 -35 C-14 -42 -10 -50 0 -50Z" fill="#d68f7f" />
        <G transform="translate(0 -28)"><Path d="M0 -22 C10 -22 14 -14 21 -7 C29 1 26 15 13 14 C7 13 5 11 0 11 C-5 11 -7 13 -13 14 C-26 15 -29 1 -21 -7 C-14 -14 -10 -22 0 -22Z" fill="url(#fxPad)" /></G>
        {toes.map(([x, y, turn]) => <Ellipse key={x} cx={0} cy={0} rx={8} ry={11} transform={`translate(${x * 1.01} ${y}) rotate(${turn})`} fill="#dc9a89" />)}
      </G>
    </Layer>
  );
};

// ---------- head ----------
export const EarL = () => {
  const ear = 'M330 330 C290 290 262 205 269 125 C273 72 286 18 303 12 C318 6 350 28 400 60 C442 90 474 128 496 160 L500 240 L420 330Z';
  return (
    <Layer box={[261, 4, 246, 332]}>
      <Defs>
        {line('fxEarL', [270, 200, 490, 150], [[0, '#ffa327'], [0.45, '#ff8216'], [0.75, '#f7590a'], [1, '#d93604']])}
        {line('fxEarLCap', [285, 40, 400, 100], [[0, '#5a3a2b'], [0.5, '#4a2c1f'], [1, '#27130d']])}
        {line('fxEarLIn', [300, 60, 350, 280], [[0, '#f58d78'], [0.35, '#ffc7ab'], [0.7, '#ffbda2'], [1, '#ef8672']])}
        {spot('fxEarLPink', [345, 110, 40, 60, -30], '#ee6f5e', 0.8)}
        {line('fxEarLFur', [340, 120, 420, 220], [[0, '#ffffff'], [0.6, '#f8efe9'], [1, '#dcc6bd']])}
      </Defs>
      <Paint d={ear} with={['fxEarL']} edge={EDGE} />
      <Path d="M269 114 C273 68 286 18 303 12 C318 6 350 28 402 62 L414 85 L401 80 L404 97 L392 94 L394 112 L380 130 H300 L288 138 L281 124 L276 126Z" fill="url(#fxEarLCap)" />
      <Path d="M269 114 C273 68 286 18 303 12 C318 6 350 28 402 62" stroke="#3a221a" strokeWidth={3} fill="none" />
      <Path d="M284 70 C290 45 298 28 306 24 C325 28 350 45 372 60" stroke="#96705c" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.28} />
      <Paint d="M345 292 C306 252 289 192 289 142 C290 96 303 50 320 47 C346 45 402 112 424 192 L410 280Z" with={['fxEarLIn', 'fxEarLPink']} edge="#c65a2a" w={2} />
      <Path d="M424 192 C412 142 392 108 350 91 C362 102 370 111 379 126 C366 117 354 114 340 117 C349 135 356 144 369 159 C354 152 344 151 330 155 C339 170 346 179 361 191 C350 181 342 178 331 179 C337 195 344 204 361 214 C350 206 342 204 333 207 C339 220 348 227 363 232 C352 229 345 233 339 241 L370 262 L424 220Z" fill="url(#fxEarLFur)" />
    </Layer>
  );
};
export const EarR = () => {
  const ear = 'M618 164 C640 124 692 72 735 45 C765 25 790 5 808 2 C828 5 848 62 855 105 C862 150 858 200 845 245 C834 285 816 312 790 332 L700 330 L618 240Z';
  return (
    <Layer box={[610, -5, 256, 344]}>
      <Defs>
        {line('fxEarR', [625, 160, 850, 240], [[0, '#ffa628'], [0.35, '#ff7d13'], [0.7, '#f7590a'], [1, '#d93604']])}
        {line('fxEarRCap', [720, 60, 850, 90], [[0, '#6b4633'], [0.5, '#472a1e'], [1, '#2e1912']])}
        {line('fxEarRIn', [800, 60, 780, 290], [[0, '#f08a76'], [0.4, '#ffc9ae'], [0.7, '#ffb79d'], [1, '#ea7864']])}
        {spot('fxEarRPink', [775, 130, 40, 80, 25], '#e8604f', 0.8)}
        {line('fxEarRFur', [780, 120, 700, 230], [[0, '#ffffff'], [0.6, '#f6ece6'], [1, '#d3bab1']])}
      </Defs>
      <Paint d={ear} with={['fxEarR']} edge={EDGE} />
      <Path d="M692 80 C730 46 785 8 808 2 C828 5 848 62 856 112 L849 119 L843 131 L838 124 L834 142 H740 L731 110 L723 95 L718 98 L715 89 L705 94 L706 83 L699 85 L704 72Z" fill="url(#fxEarRCap)" />
      <Path d="M692 80 C730 46 785 8 808 2 C828 5 848 62 856 112" stroke="#3a221a" strokeWidth={3} fill="none" />
      <Path d="M722 72 C748 50 780 28 802 18" stroke="#96705c" strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.3} />
      <Paint d="M775 296 C814 256 832 206 834 150 C836 95 820 42 805 40 C780 42 715 112 698 196 L720 290Z" with={['fxEarRIn', 'fxEarRPink']} edge="#c65a2a" w={2} />
      <Path d="M698 194 C708 150 735 115 774 93 C766 108 757 121 750 133 C760 125 768 119 780 119 C774 138 764 152 753 165 C766 159 778 156 791 158 C783 175 772 188 757 200 C770 195 780 195 792 197 C785 212 774 222 759 229 C770 226 778 227 788 232 C780 245 770 251 760 256 L745 280 L700 230Z" fill="url(#fxEarRFur)" />
    </Layer>
  );
};
export const HeadBase = () => {
  const head = 'M243 390 C275 386 296 352 310 318 C326 272 356 232 392 205 C430 176 478 157 528 157 L548 157 C543 152 538 147 533 141 C565 147 595 152 620 162 C690 176 738 214 768 262 C782 286 790 308 797 328 C812 360 832 382 858 390 C852 398 843 406 833 410 C848 414 860 419 874 423 C862 443 838 457 816 460 C828 466 838 473 846 477 C828 488 812 492 795 492 C800 495 804 499 806 503 C740 520 690 556 590 565 C520 570 470 562 400 534 C360 518 330 503 297 503 C300 497 306 491 314 486 C288 494 266 486 249 471 C264 470 277 464 288 455 C262 456 240 446 225 422 C240 417 255 413 268 408 C258 403 250 397 243 390Z';
  const muzzle = 'M225 422 C255 414 285 405 320 405 C355 406 380 436 420 436 C450 436 470 426 500 425 L540 425 C580 425 610 441 655 441 C700 441 725 409 775 408 C810 408 840 420 874 423 C862 443 838 457 816 460 C828 466 838 473 846 477 C828 488 812 492 795 492 C800 495 804 499 806 503 C740 520 690 556 590 565 C520 570 470 562 400 534 C360 518 330 503 297 503 C300 497 306 491 314 486 C288 494 266 486 249 471 C264 470 277 464 288 455 C262 456 240 446 225 422Z';
  return (
    <Layer box={[218, 134, 663, 440]}>
      <Defs>
        {line('fxHead', [430, 190, 720, 430], [[0, '#ffa327'], [0.45, '#ff8818'], [0.8, '#ff660d'], [1, '#f9560a']])}
        {spot('fxHeadGlow', [505, 235, 190, 120], '#ffbf4d', 0.8)}
        {spot('fxHeadSide', [800, 360, 130, 160, -20], '#e84204', 0.85)}
        {spot('fxHeadEyeL', [414, 335, 82, 62], '#ee4a04', 0.75)}
        {spot('fxHeadEyeR', [662, 335, 88, 64], '#ea4003', 0.8)}
        {spot('fxHeadEdge', [332, 300, 20, 100, 33], '#ffe08a', 0.85)}
        {spot('fxHeadTop', [408, 222, 78, 15, -33], '#ffe08a', 0.7)}
        {spot('fxHeadBridge', [518, 410, 85, 48], '#ffc437', 0.9)}
        {line('fxMuzzle', [520, 405, 550, 566], [[0, '#fffcf5'], [0.4, '#fdf4ed'], [0.72, '#efd9d2'], [1, '#d5a9a1']])}
        {spot('fxMuzzleSide', [790, 480, 150, 60, -15], '#dcb2aa', 0.7)}
      </Defs>
      <Paint d={head} with={['fxHead', 'fxHeadGlow', 'fxHeadSide', 'fxHeadEyeL', 'fxHeadEyeR', 'fxHeadBridge', 'fxHeadEdge', 'fxHeadTop']} edge={EDGE} />
      {/* light on the tuft */}
      <Path d="M540 146 C566 151 592 157 612 164 C590 163 568 161 556 158Z" fill="#ffc650" opacity={0.8} />
      <Paint d={muzzle} with={['fxMuzzle', 'fxMuzzleSide']} />
      <Path d="M268 408 C255 413 240 417 225 422 C240 446 262 456 288 455 C277 464 264 470 249 471 C266 486 288 494 314 486 C306 491 300 497 297 503 C330 503 360 518 400 534 C470 562 520 570 590 565 C690 556 740 520 806 503 C804 499 800 495 795 492 C812 492 828 488 846 477 C838 473 828 466 816 460 C838 457 862 443 874 423 C860 419 848 414 833 410" stroke={FUR_EDGE} strokeWidth={3} fill="none" strokeLinejoin="round" />
      <Path d="M288 455 C300 448 308 440 314 430 M314 486 C326 480 334 472 340 462 M816 460 C802 454 794 446 788 436 M795 492 C782 487 774 479 768 470" stroke="#d3a399" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.6} />
    </Layer>
  );
};
export const Blush = () => (
  <Layer box={[290, 405, 490, 90]}>
    <Defs>{spot('fxBlushL', [345, 450, 50, 34], '#ff7a6b', 0.42)}{spot('fxBlushR', [725, 450, 50, 34], '#ff7a6b', 0.42)}</Defs>
    <Ellipse cx={345} cy={450} rx={50} ry={34} fill="url(#fxBlushL)" /><Ellipse cx={725} cy={450} rx={50} ry={34} fill="url(#fxBlushR)" />
  </Layer>
);

// Eyes: a black rim, then the white and the iris in a round window (EYE_L / EYE_R) that hides what looks past its edge.
export const EYE_L = [367, 327, 95, 97], EYE_R = [609, 329, 104, 101]; // x, y, width, height
export const EyeRims = () => (
  <Layer box={[358, 310, 364, 126]}>
    <Ellipse cx={413.5} cy={370} rx={51.5} ry={55.5} fill="#0c0605" /><Ellipse cx={661} cy={373.5} rx={55.5} ry={57.5} fill="#0c0605" />
  </Layer>
);
const irisStops: Stops = [[0, '#1c0803'], [0.4, '#4a1a06'], [0.68, '#a24a0f'], [0.88, '#e8851f'], [1, '#f7a63c']];
export const IrisL = () => (
  <Layer box={[388, 334, 78, 88]}>
    <Defs>{line('fxIrisL', [420, 338, 432, 418], irisStops)}</Defs>
    <Ellipse cx={427} cy={378} rx={35.5} ry={40.5} fill="url(#fxIrisL)" stroke="#1a0803" strokeWidth={3.5} />
    <Ellipse cx={431} cy={378} rx={23} ry={25} fill="#050202" />
    <Circle cx={416.5} cy={357.5} r={9} fill="#fff" /><Circle cx={451.5} cy={388.5} r={3.6} fill="#fff" />
  </Layer>
);
export const IrisR = () => (
  <Layer box={[607, 334, 90, 94]}>
    <Defs>{line('fxIrisR', [645, 338, 655, 424], irisStops)}</Defs>
    <Ellipse cx={651} cy={381} rx={40} ry={42.5} fill="url(#fxIrisR)" stroke="#1a0803" strokeWidth={3.5} />
    <Ellipse cx={649.5} cy={380} rx={25} ry={27} fill="#050202" />
    <Circle cx={634} cy={362.5} r={9} fill="#fff" /><Circle cx={671.5} cy={394.5} r={3.9} fill="#fff" />
  </Layer>
);
export const EyesHappy = () => (
  <Layer box={[352, 336, 372, 66]}>
    <Path d="M364 391 C382 340 442 340 462 391 M610 393 C630 342 692 342 712 393" stroke="#140806" strokeWidth={13} fill="none" strokeLinecap="round" />
  </Layer>
);
export const BrowL = () => <Layer box={[382, 252, 76, 43]}><Path d="M388 289 C402 265 430 255 446 262 C455 267 454 280 447 280 C428 272 408 275 388 289Z" fill="#3f231a" /></Layer>;
export const BrowR = () => <Layer box={[621, 252, 82, 43]}><Path d="M697 289 C682 265 655 254 636 262 C625 268 625 281 632 281 C650 274 672 272 697 289Z" fill="#3f231a" /></Layer>;
export const Nose = () => (
  <Layer box={[474, 405, 92, 60]}>
    <Defs>{line('fxNose', [505, 412, 525, 462], [[0, '#73504a'], [0.4, '#4a2d29'], [1, '#26120f']])}</Defs>
    <Path d="M480 428 C480 415 498 411 518 411 C540 411 559 417 559 430 C557 445 535 461 517 461 C500 460 481 445 480 428Z" fill="url(#fxNose)" stroke="#1d0d0a" strokeWidth={3} />
    <Ellipse cx={512} cy={420} rx={20} ry={5} fill="#c9aaa2" opacity={0.5} />
    <Path d="M489 443 C493 439 500 441 502 449 M545 443 C541 439 534 441 532 449" stroke="#0c0504" strokeWidth={5} fill="none" strokeLinecap="round" />
  </Layer>
);
// The smile line stays; the open mouth hangs under it and grows from nothing.
export const MouthLine = () => (
  <Layer box={[446, 444, 166, 56]}>
    <Path d="M517 450 V477 M454 462 C458 480 478 490 493 490 C506 490 517 483 517 475 C517 483 530 492 553 492 C580 490 598 476 603 462" stroke="#140806" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Layer>
);
export const MouthOpen = () => (
  <Layer box={[456, 466, 146, 82]}>
    <Defs>{line('fxMouth', [528, 480, 528, 545], [[0, '#3d0a0c'], [1, '#8c1f22']])}</Defs>
    <Path d="M462 474 C470 486 482 490 493 490 C506 490 515 484 517 476 C520 486 532 492 553 492 C574 491 588 482 596 473 C594 515 565 543 528 543 C492 543 466 515 462 474Z" fill="url(#fxMouth)" stroke="#140806" strokeWidth={4} strokeLinejoin="round" />
    <Path d="M492 527 C504 510 552 510 564 527 C554 537 541 541 528 541 C515 541 502 537 492 527Z" fill="#f2787f" />
  </Layer>
);
