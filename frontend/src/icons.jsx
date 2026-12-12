// The app's icon set, from Phosphor. Every icon is imported from here, never
// from Phosphor directly, so the whole set can be restyled in one place.
//
// Names stay the ones the app already used. Call sites keep passing size,
// className, style and color, and can pass weight to override the default.
// The default weight is regular below 24px and light at 24px and up: light
// lines break up over the translucent glass surfaces at small sizes. A fill
// other than "none" switches to the solid weight, and strokeWidth is ignored
// because Phosphor draws each weight itself.

import { forwardRef } from 'react'
import {
  AnchorIcon,
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowSquareOutIcon,
  ArrowUpIcon,
  ArrowsOutIcon,
  BarbellIcon,
  BookOpenIcon,
  BugIcon,
  CalendarBlankIcon,
  CameraIcon,
  CaretDoubleUpIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpIcon,
  ChatIcon,
  ChatCircleIcon,
  CheckIcon,
  CheckCircleIcon,
  CircleIcon,
  CircleNotchIcon,
  ClockIcon,
  CompassIcon,
  CrownIcon,
  DatabaseIcon,
  DeviceMobileIcon,
  DotsNineIcon,
  DownloadSimpleIcon,
  EnvelopeSimpleIcon,
  FlameIcon,
  FlaskIcon,
  GearIcon,
  HandIcon,
  HouseIcon,
  InfoIcon,
  LightningIcon,
  ListIcon,
  LockSimpleIcon,
  MapPinIcon,
  MinusIcon,
  MoonIcon,
  MountainsIcon,
  PaperPlaneTiltIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
  PlayCircleIcon,
  PlusIcon,
  PulseIcon,
  PushPinIcon,
  QuestionIcon,
  RowsIcon,
  RulerIcon,
  ScissorsIcon,
  ShieldIcon,
  SignInIcon,
  SignOutIcon,
  SkipBackIcon,
  SkipForwardIcon,
  SlidersHorizontalIcon,
  SnowflakeIcon,
  StackIcon,
  StarIcon,
  StethoscopeIcon,
  SunIcon,
  TargetIcon,
  TentIcon,
  ThumbsDownIcon,
  TimerIcon,
  TrashIcon,
  TrayIcon,
  TrendDownIcon,
  TrendUpIcon,
  TriangleIcon,
  UploadSimpleIcon,
  UserIcon,
  UserCheckIcon,
  VideoCameraIcon,
  WarningIcon,
  WarningCircleIcon,
  WarningOctagonIcon,
  WindIcon,
  XIcon,
  XCircleIcon,
} from '@phosphor-icons/react'

function make(PhosphorIcon, name) {
  const Icon = forwardRef(function Icon(
    { size = 24, strokeWidth: _strokeWidth, fill, weight, ...rest },
    ref,
  ) {
    const resolved = weight ?? (fill && fill !== 'none' ? 'fill' : size >= 24 ? 'light' : 'regular')
    const labelled = rest['aria-label'] || rest['aria-labelledby']
    return (
      <PhosphorIcon
        ref={ref}
        size={size}
        weight={resolved}
        aria-hidden={labelled ? undefined : true}
        {...rest}
      />
    )
  })
  Icon.displayName = name
  return Icon
}

export const Activity = make(PulseIcon, 'Activity')
export const AlertCircle = make(WarningCircleIcon, 'AlertCircle')
export const AlertOctagon = make(WarningOctagonIcon, 'AlertOctagon')
export const AlertTriangle = make(WarningIcon, 'AlertTriangle')
export const Anchor = make(AnchorIcon, 'Anchor')
export const ArrowLeft = make(ArrowLeftIcon, 'ArrowLeft')
export const ArrowRight = make(ArrowRightIcon, 'ArrowRight')
export const ArrowUp = make(ArrowUpIcon, 'ArrowUp')
export const BookOpen = make(BookOpenIcon, 'BookOpen')
export const Bug = make(BugIcon, 'Bug')
export const Calendar = make(CalendarBlankIcon, 'Calendar')
export const Camera = make(CameraIcon, 'Camera')
export const Check = make(CheckIcon, 'Check')
export const CheckCircle = make(CheckCircleIcon, 'CheckCircle')
export const CheckCircle2 = make(CheckCircleIcon, 'CheckCircle2')
export const ChevronDown = make(CaretDownIcon, 'ChevronDown')
export const ChevronLeft = make(CaretLeftIcon, 'ChevronLeft')
export const ChevronRight = make(CaretRightIcon, 'ChevronRight')
export const ChevronUp = make(CaretUpIcon, 'ChevronUp')
export const ChevronsUp = make(CaretDoubleUpIcon, 'ChevronsUp')
export const Circle = make(CircleIcon, 'Circle')
export const Clock = make(ClockIcon, 'Clock')
export const Compass = make(CompassIcon, 'Compass')
export const Crown = make(CrownIcon, 'Crown')
export const Database = make(DatabaseIcon, 'Database')
export const Download = make(DownloadSimpleIcon, 'Download')
export const Dumbbell = make(BarbellIcon, 'Dumbbell')
export const ExternalLink = make(ArrowSquareOutIcon, 'ExternalLink')
export const Flame = make(FlameIcon, 'Flame')
export const FlaskConical = make(FlaskIcon, 'FlaskConical')
export const Grip = make(DotsNineIcon, 'Grip')
export const Hand = make(HandIcon, 'Hand')
export const HelpCircle = make(QuestionIcon, 'HelpCircle')
export const Home = make(HouseIcon, 'Home')
export const Inbox = make(TrayIcon, 'Inbox')
export const Info = make(InfoIcon, 'Info')
export const Layers = make(StackIcon, 'Layers')
export const Loader2 = make(CircleNotchIcon, 'Loader2')
export const Lock = make(LockSimpleIcon, 'Lock')
export const LogIn = make(SignInIcon, 'LogIn')
export const LogOut = make(SignOutIcon, 'LogOut')
export const Mail = make(EnvelopeSimpleIcon, 'Mail')
export const MapPin = make(MapPinIcon, 'MapPin')
export const Maximize2 = make(ArrowsOutIcon, 'Maximize2')
export const Menu = make(ListIcon, 'Menu')
export const MessageCircle = make(ChatCircleIcon, 'MessageCircle')
export const MessageSquare = make(ChatIcon, 'MessageSquare')
export const Minus = make(MinusIcon, 'Minus')
export const Moon = make(MoonIcon, 'Moon')
export const Mountain = make(MountainsIcon, 'Mountain')
export const Pause = make(PauseIcon, 'Pause')
export const Pencil = make(PencilSimpleIcon, 'Pencil')
export const Pin = make(PushPinIcon, 'Pin')
export const Play = make(PlayIcon, 'Play')
export const PlayCircle = make(PlayCircleIcon, 'PlayCircle')
export const Plus = make(PlusIcon, 'Plus')
export const RefreshCw = make(ArrowClockwiseIcon, 'RefreshCw')
export const RotateCcw = make(ArrowCounterClockwiseIcon, 'RotateCcw')
export const RotateCw = make(ArrowClockwiseIcon, 'RotateCw')
export const Ruler = make(RulerIcon, 'Ruler')
export const Scissors = make(ScissorsIcon, 'Scissors')
export const Send = make(PaperPlaneTiltIcon, 'Send')
export const Settings = make(GearIcon, 'Settings')
export const Shield = make(ShieldIcon, 'Shield')
export const SkipBack = make(SkipBackIcon, 'SkipBack')
export const SkipForward = make(SkipForwardIcon, 'SkipForward')
export const SlidersHorizontal = make(SlidersHorizontalIcon, 'SlidersHorizontal')
export const Smartphone = make(DeviceMobileIcon, 'Smartphone')
export const Snowflake = make(SnowflakeIcon, 'Snowflake')
export const Star = make(StarIcon, 'Star')
export const Stethoscope = make(StethoscopeIcon, 'Stethoscope')
export const StretchHorizontal = make(RowsIcon, 'StretchHorizontal')
export const Sun = make(SunIcon, 'Sun')
export const Target = make(TargetIcon, 'Target')
export const Tent = make(TentIcon, 'Tent')
export const ThumbsDown = make(ThumbsDownIcon, 'ThumbsDown')
export const Timer = make(TimerIcon, 'Timer')
export const Trash2 = make(TrashIcon, 'Trash2')
export const TrendingDown = make(TrendDownIcon, 'TrendingDown')
export const TrendingUp = make(TrendUpIcon, 'TrendingUp')
export const Triangle = make(TriangleIcon, 'Triangle')
export const Upload = make(UploadSimpleIcon, 'Upload')
export const User = make(UserIcon, 'User')
export const UserCheck = make(UserCheckIcon, 'UserCheck')
export const Video = make(VideoCameraIcon, 'Video')
export const Wind = make(WindIcon, 'Wind')
export const X = make(XIcon, 'X')
export const XCircle = make(XCircleIcon, 'XCircle')
export const Zap = make(LightningIcon, 'Zap')
