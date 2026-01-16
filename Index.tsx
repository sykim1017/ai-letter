import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TabSelector } from "@/components/TabSelector";
import { TextModePanel } from "@/components/TextModePanel";
import { ThemeModePanel } from "@/components/ThemeModePanel";
import { CustomModePanel } from "@/components/CustomModePanel";
import { LetterheadPreview } from "@/components/LetterheadPreview";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Download, RefreshCw, Sparkles, Check } from "lucide-react";

// ============================================
// 🎨 고품질 편지지 프롬프트 시스템
// ============================================

// 기본 품질 래퍼 - 모든 프롬프트에 적용
const BASE_QUALITY_WRAPPER = `
Create a premium A4 portrait letterhead background for printing.

CRITICAL REQUIREMENTS:
- Format: A4 portrait orientation, high resolution (300 DPI print quality)
- Center area must be completely clean, bright, and empty for handwriting
- No text, characters, numbers, logos, watermarks, symbols, or icons
- Extremely soft, desaturated pastel colors for maximum black pen visibility
- Hand-painted watercolor and gouache texture with soft brush strokes

STYLE:
`;

const QUALITY_SUFFIX = `

TECHNICAL QUALITY:
- Premium stationery illustration quality
- Soft diffused lighting, gentle luminous glow
- Colors must be VERY light and desaturated (pastel only)
- Smooth gradients, no harsh edges or strong contrast
- Clean, refined, elegant appearance

STRICTLY AVOID:
Text, characters, icons, stickers, frames, borders, posters, dark colors, neon colors, strong contrast, heavy texture, grain, noise, realistic photography style, sharp edges, busy patterns, cluttered composition.
`;

const Index = () => {
  // Tab state
  const [activeTab, setActiveTab] = useState<"text" | "theme" | "custom">("text");

  // Text mode state
  const [textPrompt, setTextPrompt] = useState("");
  const [textStyle, setTextStyle] = useState("watercolor");

  // Theme mode state
  const [themeCategory, setThemeCategory] = useState("emotion");
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);

  // Custom mode state
  const [backgroundColor, setBackgroundColor] = useState("white");
  const [pattern, setPattern] = useState("none");
  const [texture, setTexture] = useState("none");
  const [border, setBorder] = useState("none");
  const [cornerDecoration, setCornerDecoration] = useState("none");

  // Generation state
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // ============================================
  // 🖌️ 스타일 프롬프트 (텍스트 모드용)
  // ============================================
  const stylePrompts: Record<string, string> = {
    watercolor: `
Soft hand-painted watercolor style with:
- Flowing, translucent color washes
- Gentle wet-on-wet blending effects
- Visible soft brush strokes
- Dreamy, ethereal atmosphere
- Colors bleeding softly into each other
- Light paper texture showing through
`,
    illustration: `
Clean Korean-style illustration with:
- Soft cel-shading with gentle gradients
- Refined linework (very subtle or none)
- Flat color areas with soft edges
- Modern editorial illustration aesthetic
- Calm, sophisticated mood
- Minimal but intentional details
`,
    starrynight: `
Serene night sky theme with:
- Deep navy blue gradient fading to soft indigo
- Gentle twinkling stars scattered at the top
- Soft shooting star trails
- Dreamy, peaceful nocturnal atmosphere
- Stars concentrated at top, fading toward center
- Calm, contemplative mood
- Very light and desaturated for black pen visibility
`,
    minimal: `
Ultra-minimalist design with:
- Maximum clean empty space
- Single subtle color wash or gradient
- Near-invisible gentle texture
- Zen-like tranquility
- Sophisticated restraint
- Barely-there decorative touches at corners only
`,
    calming: `
Peaceful and soothing atmosphere with:
- Gentle flowing pastel gradients
- Soft cloud-like forms
- Calming blue and lavender undertones
- Meditative, serene quality
- Subtle organic flowing shapes
- Mental peace and tranquility
- Therapeutic, stress-relieving aesthetic
`,
    dreamy: `
Ethereal dreamy atmosphere with:
- Soft luminous glow effects
- Iridescent pastel gradients
- Cloud-like soft forms
- Magical, fairy-tale quality
- Gentle light rays or sparkles
- Heavenly, floating sensation
`,
  };

  // ============================================
  // 🎭 테마 프롬프트 (테마 모드용)
  // ============================================
  const themePrompts: Record<string, string> = {
    // 계절 테마
    spring: `
Warm spring cherry blossom atmosphere:
- Soft pale pink and cream gradient sky
- Delicate cherry blossom petals floating gently
- Fresh, gentle morning light
- Pale pink, soft white, light cream colors only
- Petals scattered lightly at top and bottom edges
- Center completely open and bright for writing
- Studio Ghibli-inspired hand-painted warmth
`,
    summer: `
Refreshing summer ocean breeze:
- Soft sky blue to white gradient
- Gentle turquoise water reflection at bottom
- Light, airy, refreshing atmosphere
- Pale aqua, soft white, light sky blue only
- Subtle wave patterns at very bottom edge
- Bright, clean center area
- Cool but gentle summer morning feeling
`,
    autumn: `
Gentle autumn golden hour atmosphere:
- Soft amber to cream gradient
- Delicate falling maple leaves at edges
- Warm, nostalgic golden light
- Pale orange, soft cream, light brown only
- Leaves only at corners and edges
- Cozy, peaceful autumn afternoon feeling
- Watercolor wash texture
`,
    winter: `
Peaceful winter snowfall scene:
- Soft pale blue to white gradient
- Gentle snowflakes falling softly
- Quiet, serene winter morning
- Pale ice blue, soft white, light silver only
- Snowflakes sparse and delicate
- Clean, pure, tranquil atmosphere
- Soft frost texture at edges
`,

    // 기념일 테마
    birthday: `
Joyful birthday celebration:
- Soft pastel rainbow gradient background
- Gentle confetti and small balloons at edges
- Warm, happy, celebratory mood
- Pale pink, soft yellow, light lavender mix
- Decorations only at top corners
- Bright, cheerful but not overwhelming
- Sweet party atmosphere
`,
    wedding: `
Elegant romantic wedding theme:
- Soft blush pink to cream gradient
- Delicate rose petals and subtle lace texture
- Refined, sophisticated elegance
- Pale pink, soft ivory, light gold accents
- Floral elements only at corners
- Classic, timeless romance
- Gentle pearl-like luminosity
`,
    graduation: `
Proud graduation celebration:
- Soft navy to cream gradient
- Subtle academic motifs at edges
- Dignified yet warm atmosphere
- Pale blue, soft cream, light gold accents
- Minimal decorations, maximum elegance
- Accomplished, hopeful feeling
- Clean, professional appearance
`,
    newyear: `
Fresh new year beginnings:
- Soft gold to cream gradient
- Gentle sparkles and light rays
- Hopeful, bright new start feeling
- Pale gold, soft white, light champagne tones
- Subtle celebration elements at edges
- Clean, promising atmosphere
- New dawn, fresh start energy
`,

    // 감정 테마
    love: `
Tender romantic love atmosphere:
- Soft pale pink to cream gradient flowing gently
- Very subtle, nearly invisible heart shapes scattered
- Warm, tender, affectionate mood
- Pale rose pink, soft peach, light cream only
- Delicate watercolor wash texture
- Sweet, gentle warmth throughout
- Hearts extremely faint, like watermarks
- Center bright and completely clear for love letters
`,
    gratitude: `
Warm thankful gratitude feeling:
- Soft golden amber to cream gradient
- Gentle warm light glowing softly
- Heartfelt, appreciative atmosphere
- Pale honey gold, soft cream, warm white only
- Subtle sun-kissed warmth
- Comforting, sincere mood
- Like afternoon sunlight through curtains
`,
    comfort: `
Peaceful calming comfort:
- Soft pale gray-blue to white gradient
- Gentle, soothing, tranquil atmosphere
- Quiet, meditative calm
- Pale dove gray, soft blue-gray, light white only
- Like soft clouds or gentle mist
- Peaceful, restful feeling
- Safe, embracing warmth
`,
    hope: `
Fresh hopeful new beginnings:
- Soft pale mint to white gradient
- Gentle fresh morning atmosphere
- Optimistic, uplifting mood
- Pale sage green, soft mint, light cream only
- Like fresh spring morning dew
- Clean, pure, promising feeling
- Subtle growth and renewal energy
`,
    joy: `
Bright cheerful happiness:
- Soft warm pastel gradient (peach to cream)
- Gentle, uplifting, happy atmosphere
- Cheerful but calm energy
- Pale coral, soft yellow, light cream only
- Like warm sunshine on a happy day
- Bright, positive, warm feeling
- Celebratory yet peaceful
`,

    // 풍경 테마
    mintField: `
Serene mint-colored meadow scene:
- Soft mint green to pale teal gradient background
- White cotton-like fluffy flowers scattered at the bottom
- Simple delicate grass and plant stems
- Peaceful, calming pastoral atmosphere
- Clean bright center area for writing
- Hand-drawn minimalist botanical illustration style
- Like a quiet morning in a misty meadow
- Very soft, desaturated pastel colors
`,
    yellowHill: `
Warm golden hill landscape:
- Cream to soft white background at top
- Gentle curved yellow/golden hill at bottom portion
- Simple small trees or plants on the hilltop
- Warm, cozy, peaceful afternoon feeling
- Minimalist, clean composition
- Like a children's book illustration
- Bright, cheerful but gentle atmosphere
- Center completely clean for writing
`,
    pinkSunset: `
Dreamy pink sunset over calm ocean:
- Soft lavender to pink to coral gradient sky
- Gentle pale sun or moon in upper portion
- Calm reflective water at bottom with dock or pier
- Colorful flowers at bottom corners
- Romantic, peaceful evening atmosphere
- Like a Studio Ghibli inspired scene
- Soft painterly watercolor texture
- Serene, contemplative mood
`,
    nightSea: `
Peaceful night ocean scene with crescent moon:
- Deep navy blue to dark indigo gradient at top
- Soft pink and lavender clouds at horizon
- Gentle crescent moon with soft glow
- Calm reflective water at bottom
- Scattered stars in the sky
- Silhouette elements at bottom (optional small boat)
- Dreamy, magical nighttime atmosphere
- Peaceful stargazing by the sea feeling
`,
    dawnSky: `
Early dawn sky transitioning from night to day:
- Dark navy blue at top fading to soft teal
- Scattered twinkling stars in upper portion
- Soft white fluffy clouds at bottom
- Gradient from night to dawn light
- Peaceful transition moment
- Serene, contemplative early morning
- Stars gently fading into morning light
- Clean center area for writing
`,
    cloudySky: `
Soft dreamy cloud sea atmosphere:
- Pale blue to white gradient
- Fluffy white clouds scattered throughout
- Light, airy, floating sensation
- Peaceful sky scenery
- Like floating above the clouds
- Soft, gentle morning light
- Clean, pure, heavenly atmosphere
- Center clear for writing
`,

    // 파티 테마
    colorfulParty: `
Cheerful colorful party celebration letterhead:
- Soft warm cream/ivory background
- Colorful triangular banner flags (red, yellow, green, blue) draped at top corners
- Striped party balloons (teal and cream stripes) floating at upper sides
- Party hats with stripes and confetti at bottom corners
- Colorful confetti and streamers scattered at edges
- Gift boxes with plaid patterns at bottom
- Hand-drawn playful illustration style
- Center completely clean for writing
- Festive, joyful, birthday party atmosphere
`,
    balloonFestival: `
Festive balloon celebration theme:
- Light pastel gradient background
- Colorful balloons in various sizes at corners and edges
- Balloon strings dangling gracefully
- Soft pastel colors: mint, pink, yellow, sky blue
- Party streamers and confetti accents
- Clean bright center area
- Cheerful, celebratory mood
- Children's party invitation style
`,
    confettiPop: `
Playful confetti celebration design:
- Soft pastel gradient background
- Colorful confetti pieces scattered at all edges
- Tiny star and circle shapes in rainbow pastels
- Party popper effects at corners
- Streamers curling decoratively
- Bright, fun, energetic feeling
- Center open and clean for writing
- Modern party invitation aesthetic
`,
    springBotanical: `
Whimsical spring botanical letterhead:
- Soft pale yellow to cream gradient background
- Delicate yellow and green leaves hanging from top edges
- Small teal berry branches and botanical elements
- Gentle orange butterflies floating sparsely
- Soft green watercolor hearts scattered lightly
- Watercolor splashes in pale yellow at bottom
- Plant stems and leaves growing from bottom
- Dreamy, fresh, springtime garden feeling
- Center bright and open for writing
- Hand-painted watercolor botanical illustration style
`,

    // 로맨틱 테마
    blueHearts: `
Dreamy floating blue hearts letterhead:
- Soft pale blue gradient sky background with white clouds
- Glowing neon-style heart shapes in soft blue scattered throughout
- Hearts have concentric ring glow effect
- Tiny blue hearts and star shapes floating
- Ethereal, dreamy, y2k aesthetic
- Soft luminous quality
- Center area clear for writing
- Romantic but gentle, light blue color palette only
`,
    gradientHeart: `
Large centered gradient heart design:
- White to pale blue gradient background
- Single large heart shape centered on page
- Heart has gradient from white edge to soft blue center
- Concentric heart rings creating depth
- Subtle sparkle or shimmer effects
- Simple, clean, romantic design
- Heart very soft and translucent
- Writing area within and around the heart
- Watercolor wash quality
`,
    blueRibbon: `
Elegant blue ribbon bow letterhead:
- Clean white background
- Delicate hand-painted watercolor ribbon bows in soft sky blue
- Ribbons placed at top corners and bottom left
- Flowing ribbon tails with graceful curves
- Subtle silk-like sheen texture
- Minimalist, elegant, refined design
- Very soft, desaturated blue tones
- Large clean center for writing
- Sophisticated feminine stationery style
`,
    pinkRibbon: `
Sweet pink ribbon bow letterhead:
- Soft pale pink border/frame around edges
- Central area is clean cream/ivory colored like notepaper
- Delicate watercolor ribbon bow in soft pink at top center
- Ribbon tails flowing down gracefully
- Faint horizontal lines for writing guides
- Small ribbon accent at top right corner
- Romantic, feminine, elegant stationery design
- Soft pastel pink and cream colors only
- Like a beautiful handwritten letter template
`,
    nightStarry: `
Magical starry night sky letterhead:
- Deep navy blue to dark indigo gradient background
- Scattered twinkling stars throughout the sky
- Soft wispy white/gray clouds floating across
- Single elegant shooting star with long trail
- Milky way effect with countless tiny stars
- Dreamy, peaceful, contemplative night atmosphere
- Stars concentrated more at edges, lighter center
- Cosmic dust and gentle star glow effects
- Romantic stargazing mood
- Dark background suitable for white/light colored pen
`,
  };

  // ============================================
  // 🎨 커스텀 모드 프롬프트 요소
  // ============================================
  const bgPrompts: Record<string, string> = {
    white: "Pure clean white background with very subtle warm cream undertone",
    peach: "Soft pale peach to cream vertical gradient, like gentle sunrise glow",
    sky: "Light airy sky blue to white gradient, fresh morning atmosphere",
    mint: "Fresh pale mint green to white gradient, clean spring feeling",
    lavender: "Gentle pale lavender to soft pink gradient, dreamy twilight mood",
    cream: "Warm soft cream to pale yellow gradient, cozy afternoon light",
    rose: "Delicate pale rose pink to cream gradient, romantic tender feeling",
    ice: "Cool pale ice blue to white gradient, crisp winter morning clarity",
    deepSunset: "Rich warm sunset gradient from orange to deep rose, dramatic golden hour glow, vibrant but harmonious",
    deepOcean: "Deep ocean blue to indigo gradient, mysterious underwater depth, serene and meditative",
    deepForest: "Rich emerald green to deep teal gradient, lush forest canopy, natural and grounding",
    deepPurple: "Vivid purple to deep violet gradient, royal and elegant, magical twilight atmosphere",
    nightSky: "Deep dark navy night sky, serene nocturnal atmosphere, with scattered subtle stars at top edges, peaceful stargazing mood",
  };

  const patternPrompts: Record<string, string> = {
    none: "",
    stripe: "Very faint, barely visible horizontal stripes in slightly darker shade",
    dot: "Extremely subtle polka dots, almost invisible, scattered gently",
    grid: "Nearly invisible light grid pattern, like faint graph paper",
    wave: "Very soft, gentle wave pattern at bottom edge only",
    heart: "Extremely faint heart shapes scattered sparsely, like watermarks",
    star: "Tiny, barely visible star shapes scattered very sparsely",
    flower: "Delicate, very faint flower silhouettes at edges only",
    leaf: "Soft, subtle leaf shapes at corners only, nearly transparent",
    cloud: "Very soft, fluffy cloud shapes at top edge, extremely light",
    confetti: "Tiny, pastel confetti pieces scattered very sparsely at edges",
    shootingStar: "Elegant shooting stars with long glowing trails streaking across the top portion of the sky, magical meteor shower effect",
    moon: "Beautiful crescent moon or full moon softly glowing in the corner, serene lunar presence with gentle halo",
    milkyway: "Ethereal milky way galaxy band stretching across the top, cosmic dust and countless tiny stars, dreamy astronomical wonder",
    starryNight: "Scattered twinkling stars of various sizes across the top portion, some with soft glow halos, peaceful night sky atmosphere",
  };

  const texturePrompts: Record<string, string> = {
    none: "",
    paper: "Subtle handmade paper texture, soft and organic feeling",
    watercolor: "Gentle watercolor wash texture with soft color bleeding",
    linen: "Very faint linen fabric texture, refined and elegant",
    canvas: "Subtle canvas weave texture, artistic and warm",
    parchment: "Light vintage parchment feel, aged but bright",
  };

  const borderPrompts: Record<string, string> = {
    none: "",
    solid: "Very thin, delicate solid line border in soft matching color",
    dashed: "Gentle dashed border, subtle and refined",
    dotted: "Delicate dotted border, playful but understated",
    double: "Elegant thin double-line border, classic stationery style",
  };

  const cornerPrompts: Record<string, string> = {
    none: "",
    flower: "Small, delicate watercolor flowers in corners only, very soft",
    ribbon: "Gentle ribbon flourishes in corners, elegant and refined",
    heart: "Tiny, subtle heart decorations in corners, barely visible",
    star: "Small, soft star decorations in corners, whimsical touch",
    leaf: "Delicate botanical leaves in corners, natural and organic",
    vine: "Gentle curling vines in corners, romantic and classic",
  };

  // ============================================
  // 🔧 프롬프트 빌더
  // ============================================
  const buildPrompt = (): string => {
    let corePrompt = "";

    if (activeTab === "text") {
      const styleDescription = stylePrompts[textStyle] || stylePrompts.watercolor;
      corePrompt = `
Theme/Concept: ${textPrompt}

${styleDescription}
`;
    }

    if (activeTab === "theme") {
      corePrompt = themePrompts[selectedTheme || "love"] || themePrompts.love;
    }

    if (activeTab === "custom") {
      const parts = [
        bgPrompts[backgroundColor],
        patternPrompts[pattern],
        texturePrompts[texture],
        borderPrompts[border],
        cornerPrompts[cornerDecoration],
      ].filter(Boolean);

      corePrompt = `
Custom Design Elements:
${parts.map(p => `- ${p}`).join('\n')}

Overall mood: Calm, refined, premium stationery quality
`;
    }

    // 최종 프롬프트 조합
    return `${BASE_QUALITY_WRAPPER}${corePrompt}${QUALITY_SUFFIX}`;
  };

  const handleGenerate = async () => {
    if (activeTab === "text" && !textPrompt) {
      toast.error("프롬프트를 입력해주세요.");
      return;
    }
    if (activeTab === "theme" && !selectedTheme) {
      toast.error("테마를 선택해주세요.");
      return;
    }

    setIsLoading(true);
    setGeneratedImage(null);

    try {
      const prompt = buildPrompt();
      console.log("Generating with prompt:", prompt);

      const { data, error } = await supabase.functions.invoke("generate-letterhead", {
        body: { prompt },
      });

      if (error) throw error;

      if (data.loading) {
        toast.info("모델이 로딩 중입니다. 잠시 후 다시 시도해주세요.");
        return;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setGeneratedImage(data.image);
      toast.success("편지지가 생성되었습니다!");
    } catch (error) {
      console.error("Generation error:", error);
      toast.error("생성 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;

    const link = document.createElement("a");
    link.href = generatedImage;
    link.download = "letterhead.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("다운로드가 시작되었습니다!");
  };

  const canGenerate = () => {
    if (activeTab === "text") return !!textPrompt;
    if (activeTab === "theme") return !!selectedTheme;
    return true;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-rose-50 to-amber-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-2">
            <span className="text-2xl">✨</span>
            AI 편지지 생성
          </h1>
          <p className="text-gray-600">원하는 방식으로 편지지를 만들어보세요</p>
        </div>

        <div className="max-w-6xl mx-auto">
          <Card className="shadow-lg border-0 bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              {/* Tab Selector */}
              <div className="flex justify-center mb-8">
                <TabSelector activeTab={activeTab} onTabChange={setActiveTab} />
              </div>

              <div className="grid lg:grid-cols-2 gap-8">
                {/* Left Panel - Options */}
                <div className="space-y-6">
                  {activeTab === "text" && (
                    <TextModePanel
                      prompt={textPrompt}
                      setPrompt={setTextPrompt}
                      style={textStyle}
                      setStyle={setTextStyle}
                    />
                  )}

                  {activeTab === "theme" && (
                    <ThemeModePanel
                      category={themeCategory}
                      setCategory={setThemeCategory}
                      selectedTheme={selectedTheme}
                      setSelectedTheme={setSelectedTheme}
                    />
                  )}

                  {activeTab === "custom" && (
                    <CustomModePanel
                      backgroundColor={backgroundColor}
                      setBackgroundColor={setBackgroundColor}
                      pattern={pattern}
                      setPattern={setPattern}
                      texture={texture}
                      setTexture={setTexture}
                      border={border}
                      setBorder={setBorder}
                      cornerDecoration={cornerDecoration}
                      setCornerDecoration={setCornerDecoration}
                    />
                  )}

                  {/* Generate Button */}
                  <Button
                    onClick={handleGenerate}
                    disabled={isLoading || !canGenerate()}
                    className="w-full h-14 text-lg bg-gradient-to-r from-violet-400 to-violet-500 hover:from-violet-500 hover:to-violet-600 shadow-md"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                        생성 중...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 mr-2" />
                        편지지 생성하기
                      </>
                    )}
                  </Button>
                </div>

                {/* Right Panel - Preview */}
                <div className="space-y-4">
                  <div className="text-sm font-medium text-gray-600 mb-2">미리보기</div>
                  <LetterheadPreview
                    imageUrl={generatedImage}
                    showLines={false}
                    isLoading={isLoading}
                  />

                  {generatedImage && (
                    <Button
                      onClick={handleDownload}
                      variant="outline"
                      className="w-full h-12"
                    >
                      <Download className="w-5 h-5 mr-2" />
                      PNG로 다운로드
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;
