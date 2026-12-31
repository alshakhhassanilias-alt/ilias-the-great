"""Records the narration: one designed voice, cloned for every line, several takes each."""
import torch, soundfile as sf, time, sys, os
from qwen_tts import Qwen3TTSModel
S = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad') + '/'
LINES = {
 '01': "Before I was a stone, I was water.",
 '02a': "Warm water, in a lake below Tibur, setting down everything it carried.",
 '02b': "A leaf. A reed. A little light.",
 '03': "Grain by grain, for a hundred thousand years, I settled.",
 '04a': "Then, iron.",
 '04b': "Then light.",
 '07a': "A man cut a mark in me, so that he would be paid.",
 '07b': "It is the only name I have ever had.",
 '08': "They set me in the second ring, above an arch, and pinned me there with iron.",
 '09a': "Fifty thousand voices.",
 '09b': "I would like to say I looked away. But I am a wall.",
 '10': "I held up the people who watched.",
 '11a': "Then, one year, nobody came.",
 '11b': "Grass came. Fig trees. Foxes. Snow.",
 '12': "Men came at night, for the iron.",
 '13': "And in the year thirteen forty-nine, the ground let go.",
 '14': "For a hundred years, I was part of a hill.",
 '15a': "Then came the carts. The marble went to the kilns.",
 '15b': "Gods. Senators. Somebody's mother. Burned to lime, to make mortar.",
 '16': "I was lucky. I was a useful size.",
 '17': "They cut away a third of me. What was left, they called a fountain.",
 '18a': "And then, they let the water in.",
 '18b': "I knew it at once.",
 '19': "Popes. Plague. French soldiers. Motorcycles.",
 '20': "Children put their fingers in my name.",
 '21a': "They call this city eternal. It isn't. I have watched it fall down for two thousand years.",
 '21b': "It is only that nothing here is ever thrown away.",
 '22a': "And the water is taking me back. A grain at a time.",
 '22b': "In a hundred thousand years, I will be a lake.",
 '23a': "Someone will find me.",
 '23b': "They'll have a use for me.",
}
if __name__ == '__main__':
    torch.set_num_threads(4)
    takes = int(sys.argv[1]) if len(sys.argv) > 1 else 3; only = sys.argv[2:] or list(LINES)
    m = Qwen3TTSModel.from_pretrained(S + 'dl/qwen_base', device_map='cpu', dtype=torch.bfloat16)
    p = m.create_voice_clone_prompt(ref_audio=S + 'audio/cast_oldwoman.wav', ref_text="Before I was a stone, I was water. A man cut a mark in me, so that he would be paid. It is the only name I have ever had.")
    for k in only:
        for t in range(takes):
            f = f'{S}audio/vo/{k}_{t}.wav'
            if os.path.exists(f): continue
            t0 = time.time(); torch.manual_seed(100 * t + 17)
            w, sr = m.generate_voice_clone(text=LINES[k], language='English', voice_clone_prompt=p, max_new_tokens=220)
            sf.write(f, w[0], sr); print(k, t, round(len(w[0]) / sr, 2), 's  in', round(time.time() - t0), flush=True)
