#ifndef COMMONCAMFUNC_H
#define COMMONCAMFUNC_H


#include <string>
#include "opencv2/opencv.hpp"

int encoding2mat_type(const std::string & encoding);

std::string mat_type2encoding(int mat_type);

#endif