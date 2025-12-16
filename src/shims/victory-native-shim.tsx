import React from 'react';
import { View } from 'react-native';

export const VictoryTheme = {
  material: {},
  dark: {},
};

export const VictoryChart: React.FC<any> = ({ children, ..._props }) => {
  return <View>{children}</View>;
};

export const VictoryAxis: React.FC<any> = (_props) => {
  return null;
};

export const VictoryBar: React.FC<any> = (_props) => {
  return null;
};

export const VictoryLine: React.FC<any> = (_props) => {
  return null;
};

export const VictoryPie: React.FC<any> = (_props) => {
  return null;
};


