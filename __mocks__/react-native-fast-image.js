/**
 * Mock for react-native-fast-image
 * Provides Image-like component for Jest tests
 */

import React from 'react';
import { Image } from 'react-native';

const FastImage = (props) => {
  // Map FastImage props to Image props
  const { source, ...otherProps } = props;
  return React.createElement(Image, { source, ...otherProps });
};

FastImage.resizeMode = {
  contain: 'contain',
  cover: 'cover',
  stretch: 'stretch',
  center: 'center',
};

FastImage.priority = {
  low: 'low',
  normal: 'normal',
  high: 'high',
};

FastImage.cacheControl = {
  immutable: 'immutable',
  web: 'web',
  cacheOnly: 'cacheOnly',
};

FastImage.preload = jest.fn();
FastImage.clearMemoryCache = jest.fn();
FastImage.clearDiskCache = jest.fn();

export default FastImage;
