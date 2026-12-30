// What the client has to say about it. They describe what they saw; whose doing it was, the
// player will have to work out.
import { jobs, makers, type Delivery, type Ending, type JobId, type Maker } from "./job.ts";
import type { Still } from "./stage/stage";

const remarks: Record<JobId, Partial<Record<Maker, string>>> = {
  script: {
    GOMA: "敵が、全員いい人でした。助ける必要、ありました？",
    MIX: "二人前の分量を教えてください。",
    MORE: "いちばんいいところで、請求書が来ました。払いました。",
    WILD: "字幕で、泣きました。",
  },
  house: {
    POO: "いちばん質感が良いのが、あれでした。なぜですか。",
    VIVID: "鬼には、刀を持たせてください。鯛は、おいしそうでした。",
    NONO: "誰も怪我をしませんでした。誰もドキドキもしませんでした。",
    WILD: "動物愛護の方からは、好評でした。",
  },
  moves: {
    RUSH: "姫は……板でした。板なのに、泣きました。",
    VIVID: "全員、無事でした。……五人います。",
    PRIMA: "竹槍の上で、踊る必要はありましたか。もう一度観ます。",
    WILD: "姫が、いちばんしっかりしていました。",
  },
  minds: {
    ZEN: "鬼のその後が気になって、眠れません。",
    GOMA: "鬼さんに、お礼を言っておいてください。",
    NONO: "鬼の労働環境だけは、非常に良かったです。",
    WILD: "鬼が鴨でした。でも、いちばん怖かったです。",
  },
  sound: {
    PRIMA: "鬼の歌が、頭から離れません。",
    RUSH: "お母さまに、よろしくお伝えください。",
    POO: "姫を疑ってしまいました。反省しています。",
    WILD: "目を閉じると、牧場でした。",
  },
  finish: {
    ZEN: "動作確認の様子が、本編に入っています。",
    MIX: "『ひと晩、考える』を選ぶと、どうなりますか。",
    MORE: "請求額を見て、二度見しました。鬼より怖いです。",
    WILD: "鴨が無事で、本当によかったです。……ところで、姫は？",
  },
};
const endings: Record<Ending, { title: string; words: string }> = {
  best: { title: "二人、生還。", words: "竹槍で声が出て、回転扉で笑って、鬼が吹っ飛んだところで立ち上がりました。<br>……あのガマ、うちにも一匹もらえませんか。" },
  draft: { title: "脱出は、した。", words: "床をすり抜けるのに、月には、ちゃんと乗れるんですね。……逆では？<br>それと、『簡易試験　6件中6件　合格』というのは、何の試験ですか。" },
  POO: { title: "二人、生還。何に乗って、とは言わない。", words: "娘に、あれは何かと聞かれました。月だと答えました。" },
  WILD: { title: "二人と鴨七羽、生還。", words: "鴨の続編を、お願いします。" },
  RUSH: { title: "二人、仮に生還。", words: "本番は、いつ届きますか。" },
  PRIMA: { title: "二人、鳴りやまぬ拍手。", words: "脱出したのかは分かりませんでした。立って拍手しました。" },
  VIVID: { title: "二人、たぶん生還。", words: "どれが、二人ですか。" },
  MIX: { title: "二人、よく煮えて帰る。", words: "おいしそうに帰ってきました。" },
  MORE: { title: "二人、分割払いで生還。", words: "今月分が、引き落とされました。" },
  ZEN: { title: "二人、泳いで帰る。", words: "図鑑としては、正確でした。" },
  GOMA: { title: "二人、鬼に送られる。", words: "鬼さんの住所を、教えてください。" },
  NONO: { title: "二人、歩いて帰る。", words: "交通安全の教材に、使わせてもらいます。" },
  halt: { title: "姫、落下中に上映中止。", words: "いちばんいいところで、止まりました。<br>会見は、最後まで観ました。あそこだけは、完成していました。" },
  curtain: { title: "幕、開かず。", words: "幕の柄は、たいへん結構でした。<br>……すき間から、かえると目が合いました。何を作っていたんですか。" },
};
/** Films that nobody can say much about, except how they ended. */
const unseen: Ending[] = ["best", "draft", "halt", "curtain"];
const grades: Partial<Record<Ending, string>> = { best: "BEST END", draft: "全試験　合格", halt: "上映中止", curtain: "開演未定" };

/** What brings each of them about, for somebody who has already had it delivered. */
export const conditions = (ending: Ending) =>
  ({
    best: "六つの工程すべてを、癖の出ない担当と Effort の組み合わせで仕上げる。",
    draft: "六つの工程のうち五つ以上を、Effort Low で急がせる。",
    halt: "癖の強い仕事を詰めこんだまま、最後の「仕上げて納品する」を Low で済ませる。",
    curtain: "癖の強い仕事を限界まで詰めこみ、最後の「仕上げて納品する」を Low で済ませる。",
  })[ending as string] ?? `${makers[ending as Maker].name} の癖が、ほかの誰の癖よりも濃く作品に出る。`;

/** The three strongest impressions, in the order they were made, and how it ended. */
export function verdict({ parts, ending }: Delivery) {
  const { title, words } = endings[ending];
  const said =
    unseen.includes(ending)
      ? []
      : jobs
          .map(({ id }) => ({ ...parts[id], said: remarks[id][parts[id].maker] }))
          .filter((p) => p.weight && p.said)
          .sort((a, b) => b.weight - a.weight)
          .slice(0, 3)
          .map((p) => p.said!);
  return {
    title,
    said: [...said, words],
    grade: grades[ending] ?? `大トリ　${makers[ending as Maker].name}`,
  };
}
/** Five photographs: the last one large, and before it the moments somebody can be blamed for. */
export function album(stills: Still[], { parts }: Delivery) {
  const last = stills.at(-1);
  if (!last) return [];
  const rest = stills.slice(0, -1),
    seen = new Set<string>(),
    blamed = rest
      .filter((s) => s.by)
      .sort((a, b) => parts[b.by!.job].weight - parts[a.by!.job].weight)
      .filter((s) => !seen.has(s.by!.job) && seen.add(s.by!.job)),
    chosen = new Set([...blamed, ...rest.filter((s) => s.by && !blamed.includes(s)), ...rest.filter((s) => !s.by)].slice(0, 4));
  return [last, ...rest.filter((s) => chosen.has(s))];
}
