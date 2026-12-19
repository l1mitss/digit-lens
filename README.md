# Digit Lens

Draw a digit, inspect its 8×8 input grid and explore the predictions of a Python-trained logistic regression model. All inference runs in the browser.

[Open the interactive demo](https://l1mitss.github.io/digit-lens/?v=af4d2bda) · [Amar Sultan](https://github.com/l1mitss)

[![Digit Lens demo preview](preview.webp)](https://l1mitss.github.io/digit-lens/?v=af4d2bda)

## Try it

Adjust the brush width, erase a stroke or step backward and forward. Tap a model input to flip its intensity and watch the scores change. Editing a pixel replaces the drawing with the 8 × 8 grid. Keep up to eight sketches in memory to compare or restore them, or download the current drawing as a PNG.

## From pen stroke to prediction

Draw a single digit, add strokes or choose one of ten test samples. The canvas crops the ink, fits it into a centered 6-by-8 region, then measures alpha in an 8-by-8 grid. The classifier computes one linear score per digit, subtracts the largest score for numerical stability and applies softmax. Blank canvases abstain.

## Reproduce the result

Use Python 3.12 in a virtual environment and Node 22+ for the JavaScript tests.

```sh
python -m pip install -r requirements.txt
python train.py
node --test model.test.mjs
python -m http.server 8000
```

Open http://localhost:8000. Training exports the rounded coefficients, example images and confusion matrix to [model.json](model.json). The browser uses these coefficients directly, without a prediction server.

The stratified split with seed 42 reserves 360 of 1,797 images for evaluation. The exported model classified **344/360 (95.6%)** correctly on that split. This does not measure freehand performance. The model report shows every class pair, including errors.

Data from the [UCI Optical Recognition of Handwritten Digits dataset](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits), E. Alpaydin and C. Kaynak, via scikit-learn. Example images are normalized from the original 0–16 range. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
