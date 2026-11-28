/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

int main(void)
{
    int value = 1;
    switch (value) //>> 4.0.2
    {
        case 1:
            break;
    }
    switch (value)
    {
        case 1:
            break;
        default:
            break;
    }
    switch (value) //>> 4.0.2
    {
        case 1:
            switch (value + 1)
            {
                case 2:
                    break;
                default:
                    break;
            }
            break;
    }
    for (int i = 0; i < 2; i++)
    {
        for (int j = 0; j < 2; j++)
        {
            if (i == j)
            {
                while (value > 0) //>> 4.0.1
                {
                    value--;
                }
            }
        }
    }
    if (value > 0)
    {
        value = 1;
    }
    else if (value < 0)
    {
        value = 2;
    }
    else
    {
        value = 0;
    }
    return 0;
}
