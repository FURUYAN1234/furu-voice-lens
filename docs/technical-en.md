# FURU Voice Lens v1.0.0
## Text-independent comparison and sensitivity to recording conditions

### Task
Two recordings may contain different utterances. Each should contain a single consenting speaker. The system reports similarity, dissimilarity or an inconclusive result. It cannot establish identity, evidentiary authenticity or whether speech is synthetic.

**AI estimates can be wrong. A similarity score is not an identity probability.**

### Embeddings
The input is resampled to mono at 16 kHz. Silero VAD identifies speech in blocks of 512 samples. For $T$ seconds of speech, the implementation uses $N=\lceil T/6\rceil$ segments. CAM++ and ERes2NetV2 independently produce speaker representations from 80-dimensional acoustic features. The direction of the sum of unit vectors is computed separately for each recording and each encoder.

$$v=\operatorname{unit}\left(\sum_i \operatorname{unit}(x_i)\right),\qquad s=v_A^\top v_B$$

### Withholding a decision
Less than 1.5 seconds of speech or a clipping candidate ratio above 2.5% calls for a new recording. Duplicate audio also yields an inconclusive result. Cross-segment scores that span below 0.38 and above 0.62, or within-clip consistency below 0.73, trigger a hold. Remaining pairs must meet 0.630 or higher in both models for a similar result, or 0.450 or lower in both for dissimilarity. The thresholds are provisional and uncalibrated.

### Perturbations
Each of four transformations is applied to one recording at a time, with the other unchanged. Gain scales by $10^{-12/20}$. Added noise targets $\operatorname{RMS}(x)10^{-15/20}$. The other conditions approximate a telephone passband and early reflections at 59, 108 and 186 milliseconds. These are stress tests, not a reconstruction of actual codec or packet loss effects. Any change in decision leads to an inconclusive final result.

| Input / 音声 | Change / 加工 | CAM++ | ERes2NetV2 |
|---|---|---:|---:|
| A | Gain / 音量 · 音量 −12 dB | 0.337 | 0.380 |
| B | Gain / 音量 · 音量 −12 dB | 0.333 | 0.368 |
| A | Band limit / 帯域制限 · 通話帯域の近似 | 0.326 | 0.360 |
| B | Band limit / 帯域制限 · 通話帯域の近似 | 0.335 | 0.375 |
| A | Noise / 雑音 · 雑音 ＋15 dB S/N | 0.235 | 0.255 |
| B | Noise / 雑音 · 雑音 ＋15 dB S/N | 0.296 | 0.340 |
| A | Reflections / 反射音 · 残響の近似 | 0.287 | 0.383 |
| B | Reflections / 反射音 · 残響の近似 | 0.324 | 0.322 |


### Reproduction and limitations
The same synthetic voice reading different text yielded 0.948 and 0.927. Two synthetic voices yielded 0.334 and 0.376. Duplicate and too-short inputs yielded holds. The Windows speech-analysis run returned 11 paired observations from a single audio request. Astra's comments have no vote in the decision.

These are functional checks. A population study would require consented recordings with disjoint tuning and evaluation speakers, crossed recording dates and devices, multiple languages, gain changes and compression conditions. Report the total pairs, abstention rate and false accept and reject counts with denominators both including and excluding holds. This separates an apparent gain caused by withholding more decisions from a change in discrimination.

[Implementation](https://github.com/FURUYAN1234/furu-voice-lens) · [3D-Speaker](https://github.com/modelscope/3D-Speaker) · [Silero VAD](https://github.com/snakers4/silero-vad) · [Sample credits](../samples.txt)
