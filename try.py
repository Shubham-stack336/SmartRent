from ml.preprocessing.preprocess import load_data, split_features_target

df = load_data("ml/data/raw/data.csv")
X, y = split_features_target(df)
print(X.shape, y.shape)
print(X.columns.tolist())
